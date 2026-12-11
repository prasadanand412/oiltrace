import hashlib
import hmac
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

try:
    import psycopg2 as _psycopg2
    import psycopg2.extras as _psycopg2_extras

    _INTEGRITY_ERRORS = (sqlite3.IntegrityError, _psycopg2.errors.UniqueViolation)
except Exception:  # psycopg2 only required when OILTRACE_DATABASE_URL is set
    _psycopg2 = None
    _psycopg2_extras = None
    _INTEGRITY_ERRORS = (sqlite3.IntegrityError,)


DB_PATH = os.getenv("OILTRACE_DB_PATH", str(Path(__file__).with_name("oiltrace.db")))
# When set, users are stored in Postgres (Supabase) schema `oiltrace`
# instead of the local SQLite file, which is ephemeral on Render free tier.
DATABASE_URL = os.getenv("OILTRACE_DATABASE_URL", "").strip()
IS_POSTGRES = bool(DATABASE_URL)
ENVIRONMENT = os.getenv("OILTRACE_ENV", os.getenv("ENVIRONMENT", "development")).strip().lower()
IS_PRODUCTION = ENVIRONMENT in {"production", "prod"}
DEFAULT_SECRET_PLACEHOLDER = "change-this-secret-in-production"
SECRET_KEY = os.getenv("OILTRACE_SECRET_KEY", DEFAULT_SECRET_PLACEHOLDER)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

if IS_PRODUCTION and SECRET_KEY == DEFAULT_SECRET_PLACEHOLDER:
    raise RuntimeError(
        "CRITICAL SECURITY CONFIGURATION ERROR: OILTRACE_SECRET_KEY is using the default insecure placeholder "
        "while running in production mode. You must configure a strong random secret via the OILTRACE_SECRET_KEY environment variable."
    )

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


@contextmanager
def _db():
    if IS_POSTGRES:
        if _psycopg2 is None:
            raise RuntimeError("psycopg2 is required when OILTRACE_DATABASE_URL is set")
        conn = _psycopg2.connect(
            DATABASE_URL, cursor_factory=_psycopg2_extras.RealDictCursor
        )
        try:
            cur = conn.cursor()
            cur.execute("SET search_path TO oiltrace, public")
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()
    else:
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


def _execute(conn, sql, params=()):
    if IS_POSTGRES:
        sql = sql.replace("?", "%s")
    cur = conn.cursor()
    cur.execute(sql, params)
    return cur


def _init_db():
    with _db() as conn:
        if IS_POSTGRES:
            _execute(conn, "CREATE SCHEMA IF NOT EXISTS oiltrace")
            _execute(conn, "SET search_path TO oiltrace, public")
            _execute(
                conn,
                """
                CREATE TABLE IF NOT EXISTS users (
                    id SERIAL PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    last_login TEXT,
                    is_logged_in INTEGER NOT NULL DEFAULT 0,
                    is_admin INTEGER NOT NULL DEFAULT 0
                )
                """,
            )
        else:
            _execute(
                conn,
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    salt TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    last_login TEXT,
                    is_logged_in INTEGER NOT NULL DEFAULT 0,
                    is_admin INTEGER NOT NULL DEFAULT 0
                )
                """,
            )

            columns = {
                row["name"]
                for row in _execute(
                    conn, "PRAGMA table_info(users)"
                ).fetchall()
            }

            if "last_login" not in columns:
                _execute(
                    conn, "ALTER TABLE users ADD COLUMN last_login TEXT"
                )

            if "is_logged_in" not in columns:
                _execute(
                    conn,
                    """
                    ALTER TABLE users
                    ADD COLUMN is_logged_in INTEGER NOT NULL DEFAULT 0
                    """,
                )

            if "is_admin" not in columns:
                _execute(
                    conn,
                    """
                    ALTER TABLE users
                    ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0
                    """,
                )

        count = _execute(conn, "SELECT COUNT(*) AS count FROM users").fetchone()["count"]
        if count == 0:
            if IS_PRODUCTION:
                # In production, never insert default demo credentials ('admin' / 'admin123').
                custom_admin_user = os.getenv("OILTRACE_ADMIN_USERNAME", "").strip()
                custom_admin_pw = os.getenv("OILTRACE_ADMIN_PASSWORD", "").strip()
                if custom_admin_user and custom_admin_pw:
                    if custom_admin_pw == "admin123":
                        raise RuntimeError(
                            "Production administrator password cannot be the default demo password ('admin123')."
                        )
                    admin_hash, admin_salt = _hash_password(custom_admin_pw)
                    _execute(
                        conn,
                        """
                        INSERT INTO users (username, password_hash, salt, created_at, last_login, is_logged_in, is_admin)
                        VALUES (?, ?, ?, ?, NULL, 0, 1)
                        """,
                        (custom_admin_user, admin_hash, admin_salt, datetime.now(timezone.utc).isoformat()),
                    )
            else:
                admin_hash, admin_salt = _hash_password("admin123")
                _execute(
                    conn,
                    """
                    INSERT INTO users (username, password_hash, salt, created_at, last_login, is_logged_in, is_admin)
                    VALUES (?, ?, ?, ?, NULL, 0, 1)
                    """,
                    ("admin", admin_hash, admin_salt, datetime.now(timezone.utc).isoformat()),
                )


def _hash_password(
    password: str,
    salt_hex: Optional[str] = None,
):
    salt = (
        bytes.fromhex(salt_hex)
        if salt_hex
        else os.urandom(16)
    )

    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt,
        120_000,
    )

    return derived.hex(), salt.hex()


def _verify_password(
    password: str,
    password_hash: str,
    salt: str,
):
    calculated, _ = _hash_password(
        password,
        salt,
    )

    return hmac.compare_digest(
        calculated,
        password_hash,
    )


def register_user(
    username: str,
    password: str,
):
    username = username.strip()

    if len(username) < 3:
        raise ValueError(
            "Username must contain at least 3 characters."
        )

    if len(password) < 6:
        raise ValueError(
            "Password must contain at least 6 characters."
        )

    password_hash, salt = _hash_password(password)

    try:
        with _db() as conn:
            _execute(conn, 
                """
                INSERT INTO users (
                    username,
                    password_hash,
                    salt,
                    created_at,
                    last_login,
                    is_logged_in,
                    is_admin
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    username,
                    password_hash,
                    salt,
                    datetime.now(timezone.utc).isoformat(),
                    None,
                    0,
                    0,
                ),
            )

    except _INTEGRITY_ERRORS:
        raise ValueError(
            "Username already exists."
        )

    return {
        "username": username
    }


def authenticate_user(
    username: str,
    password: str,
):
    username = username.strip()

    with _db() as conn:
        row = _execute(conn, 
            """
            SELECT
                id,
                username,
                password_hash,
                salt,
                is_admin
            FROM users
            WHERE username = ?
            """,
            (username,),
        ).fetchone()

        if not row:
            return None

        if not _verify_password(
            password,
            row["password_hash"],
            row["salt"],
        ):
            return None

        if IS_PRODUCTION and (username.lower() == "admin" and password == "admin123"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Default demo credentials ('admin' / 'admin123') are strictly disabled in production mode.",
            )

        login_time = datetime.now(
            timezone.utc
        ).isoformat()

        _execute(conn, 
            """
            UPDATE users
            SET
                last_login = ?,
                is_logged_in = 1
            WHERE id = ?
            """,
            (
                login_time,
                row["id"],
            ),
        )

    return {
        "username": row["username"],
        "last_login": login_time,
        "is_logged_in": True,
        "is_admin": bool(row["is_admin"]),
    }


def logout_user(username: str):
    username = username.strip()

    with _db() as conn:
        row = _execute(conn, 
            """
            SELECT id, username
            FROM users
            WHERE username = ?
            """,
            (username,),
        ).fetchone()

        if not row:
            return False

        _execute(conn, 
            """
            UPDATE users
            SET is_logged_in = 0
            WHERE id = ?
            """,
            (row["id"],),
        )

    return True


def get_all_users():
    with _db() as conn:
        rows = _execute(conn, 
            """
            SELECT
                id,
                username,
                created_at,
                last_login,
                is_logged_in,
                is_admin
            FROM users
            ORDER BY created_at DESC
            """
        ).fetchall()

    return [
        {
            "id": row["id"],
            "username": row["username"],
            "created_at": row["created_at"],
            "last_login": row["last_login"],
            "is_logged_in": bool(row["is_logged_in"]),
            "is_admin": bool(row["is_admin"]),
        }
        for row in rows
    ]


def get_user_by_username(username: str):
    with _db() as conn:
        row = _execute(conn, 
            """
            SELECT
                id,
                username,
                is_admin
            FROM users
            WHERE username = ?
            """,
            (username,),
        ).fetchone()

    if not row:
        return None

    return {
        "id": row["id"],
        "username": row["username"],
        "is_admin": bool(row["is_admin"]),
    }


def create_access_token(
    data: dict,
    expires_delta: Optional[timedelta] = None,
):
    payload = data.copy()

    expire = datetime.now(timezone.utc) + (
        expires_delta
        or timedelta(minutes=15)
    )

    payload["exp"] = expire

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM,
    )


def get_current_user(
    token: str = Depends(oauth2_scheme),
):
    credentials_error = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={
            "WWW-Authenticate": "Bearer"
        },
    )

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        username = payload.get("sub")

        if not username:
            raise credentials_error

    except jwt.PyJWTError:
        raise credentials_error

    with _db() as conn:
        row = _execute(conn, 
            """
            SELECT
                username,
                is_admin
            FROM users
            WHERE username = ?
            """,
            (username,),
        ).fetchone()

    if not row:
        raise credentials_error

    return {
        "username": row["username"],
        "is_admin": bool(row["is_admin"]),
    }


def get_current_admin(
    current_user=Depends(get_current_user),
):
    if not current_user["is_admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )

    return current_user


_init_db()
