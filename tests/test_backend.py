"""Automated integration tests for OilTrace unified backend using standard unittest."""

import os
import sys
import unittest
from unittest.mock import AsyncMock, patch
from pathlib import Path
from fastapi.testclient import TestClient

# Ensure backend and repository root are on sys.path
REPO_ROOT = Path(__file__).resolve().parents[1]
BACKEND_ROOT = REPO_ROOT / "backend"
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

# Use isolated temporary test database
os.environ["OILTRACE_DB_PATH"] = str(REPO_ROOT / "tests" / "test_oiltrace.db")

from main import app  # noqa: E402


class TestOilTraceBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        test_db = REPO_ROOT / "tests" / "test_oiltrace.db"
        if test_db.exists():
            try:
                test_db.unlink()
            except Exception:
                pass
        from auth import _init_db
        _init_db()
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        test_db = REPO_ROOT / "tests" / "test_oiltrace.db"
        if test_db.exists():
            try:
                test_db.unlink()
            except Exception:
                pass

    def test_01_root_and_health(self):
        res = self.client.get("/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["status"], "running")

        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "healthy")

    def test_02_auth_workflow(self):
        # 1. Register a new user
        reg_payload = {"username": "marine_officer", "password": "securepassword123"}
        res = self.client.post("/auth/register", json=reg_payload)
        self.assertEqual(res.status_code, 200)
        self.assertIn("User registered", res.json()["message"])

        # 2. Login with form data
        login_res = self.client.post(
            "/auth/login",
            data={"username": "marine_officer", "password": "securepassword123"},
        )
        self.assertEqual(login_res.status_code, 200)
        token = login_res.json()["access_token"]
        self.assertTrue(bool(token))

        headers = {"Authorization": f"Bearer {token}"}

        # 3. Check /me
        me_res = self.client.get("/me", headers=headers)
        self.assertEqual(me_res.status_code, 200)
        self.assertEqual(me_res.json()["username"], "marine_officer")

        # 4. Logout
        logout_res = self.client.post("/auth/logout", headers=headers)
        self.assertEqual(logout_res.status_code, 200)

    def test_03_simulation_and_prediction(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        self.assertEqual(login_res.status_code, 200)
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # Test /simulate
        sim_payload = {
            "latitude": 26.5,
            "longitude": 51.5,
            "volume": 50.0,
            "hours": 12,
            "wind_speed": 15.0,
            "wind_direction": 315.0,
        }
        sim_res = self.client.post("/simulate", json=sim_payload, headers=headers)
        self.assertEqual(sim_res.status_code, 200)
        data = sim_res.json()
        self.assertIn("geojson", data)
        self.assertGreater(data["particles"], 0)

        # Test /predict
        pred_payload = {
            "latitude": 26.5,
            "longitude": 51.5,
            "spill_volume_tons": 500.0,
            "wind_speed_kmh": 25.0,
            "current_speed_kmh": 2.0,
            "distance_to_coast_km": 15.0,
        }
        pred_res = self.client.post("/predict", json=pred_payload, headers=headers)
        self.assertEqual(pred_res.status_code, 200)
        pred_data = pred_res.json()
        self.assertIn("risk_score", pred_data)
        self.assertIn("severity", pred_data)

    def test_04_stage2_backtracking(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        backtrack_payload = {
            "latitude": 26.5,
            "latitude_direction": "N",
            "longitude": 51.5,
            "longitude_direction": "E",
            "time": "2026-08-27T12:00:00",
            "duration_hours": 24,
            "steps": 12,
        }
        res = self.client.post("/backtrack", json=backtrack_payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        result = res.json()
        self.assertIn("estimated_source", result)
        self.assertIn("geojson", result)
        self.assertIn("trajectory", result)

    def test_05_stage3_attribution(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        attr_payload = {
            "source_latitude": 26.5,
            "source_longitude": 51.5,
            "source_time": "2026-08-26T12:00:00",
        }
        res = self.client.post("/attribution", json=attr_payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        result = res.json()
        self.assertIn("candidates", result)
        self.assertGreater(len(result["candidates"]), 0)
        top_candidate = result["candidates"][0]
        self.assertTrue("MT KAVERI" in top_candidate["name"] or top_candidate["mmsi"] == 251765553)

    def test_06_stage1_sar_analysis(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        demo_img = REPO_ROOT / "ml" / "detection" / "data" / "test" / "sentinel" / "image" / "0.png"
        self.assertTrue(demo_img.is_file())

        with open(demo_img, "rb") as f:
            res = self.client.post(
                "/sar/analyze",
                files={"image": ("0.png", f, "image/png")},
                headers=headers,
            )
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["status"], "completed")
        self.assertIn("result", data)
        self.assertGreater(data["result"]["oil_pixel_count"], 0)
        self.assertIn("mask_png_base64", data["result"])

    def test_07_production_security_enforcement(self):
        import importlib
        from fastapi import HTTPException
        import auth

        prev_env = os.environ.get("OILTRACE_ENV")
        prev_secret = os.environ.get("OILTRACE_SECRET_KEY")
        try:
            # 1. In production, default secret is rejected
            os.environ["OILTRACE_ENV"] = "production"
            os.environ["OILTRACE_SECRET_KEY"] = "change-this-secret-in-production"
            with self.assertRaises(RuntimeError):
                importlib.reload(auth)

            # 2. In production with valid secret, default admin123 is rejected
            os.environ["OILTRACE_SECRET_KEY"] = "a-secure-production-random-secret-key-987654"
            importlib.reload(auth)
            with self.assertRaises(HTTPException) as ctx:
                auth.authenticate_user("admin", "admin123")
            self.assertEqual(ctx.exception.status_code, 403)
        finally:
            if prev_env is not None:
                os.environ["OILTRACE_ENV"] = prev_env
            else:
                os.environ.pop("OILTRACE_ENV", None)
            if prev_secret is not None:
                os.environ["OILTRACE_SECRET_KEY"] = prev_secret
            else:
                os.environ.pop("OILTRACE_SECRET_KEY", None)
            importlib.reload(auth)


    def test_08_backtrack_10_decimal_precision(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # 10 decimal places coordinates
        lat_10 = 18.5204123456
        lon_10 = 73.8567123456

        backtrack_payload = {
            "latitude": lat_10,
            "latitude_direction": "N",
            "longitude": lon_10,
            "longitude_direction": "E",
            "time": "2026-08-27T12:00:00",
            "duration_hours": 24,
            "steps": 12,
        }
        res = self.client.post("/backtrack", json=backtrack_payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()

        # Check observed location precision is preserved to 10 decimals
        self.assertEqual(data["observed_location"]["latitude"], lat_10)
        self.assertEqual(data["observed_location"]["longitude"], lon_10)

        # Check trajectory starting point preserves 10 decimals
        self.assertEqual(data["trajectory"][0]["latitude"], lat_10)
        self.assertEqual(data["trajectory"][0]["longitude"], lon_10)

        # Check estimated source coordinates are not rounded to 4 decimals
        src = data["estimated_source"]
        self.assertIsInstance(src["latitude"], float)
        self.assertIsInstance(src["longitude"], float)

        # Test with 4 and 8 decimal places
        payload_8 = {
            "latitude": 18.12345678,
            "latitude_direction": "N",
            "longitude": 73.12345678,
            "longitude_direction": "E",
            "time": "2026-08-27T12:00:00",
            "duration_hours": 12,
            "steps": 6,
        }
        res_8 = self.client.post("/backtrack", json=payload_8, headers=headers)
        self.assertEqual(res_8.status_code, 200)
        self.assertEqual(res_8.json()["observed_location"]["latitude"], 18.12345678)
        self.assertEqual(res_8.json()["observed_location"]["longitude"], 73.12345678)

    def test_09_backtrack_hemisphere_sign_handling(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # Southern and Western hemispheres must produce negative signed coordinates
        backtrack_payload = {
            "latitude": 26.5000000001,
            "latitude_direction": "S",
            "longitude": 51.5000000002,
            "longitude_direction": "W",
            "time": "2026-08-27T12:00:00",
            "duration_hours": 12,
            "steps": 6,
        }
        res = self.client.post("/backtrack", json=backtrack_payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["observed_location"]["latitude"], -26.5000000001)
        self.assertEqual(data["observed_location"]["longitude"], -51.5000000002)

    def test_10_backtrack_boundary_values(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # Coordinate validation and backtracking should support exact extrema
        # independently of whether Open-Meteo has environmental data there.
        environment = {
            "weather": {"wind_speed_10m_kmh": 0, "wind_direction_10m_deg": 0},
            "marine": {"ocean_current_velocity_kmh": 0, "ocean_current_direction_deg": 0},
        }
        with patch("main.get_environment", new=AsyncMock(return_value=environment)) as get_environment:
            for lat, lon in [(0.0, 0.0), (90.0, 180.0)]:
                payload = {
                    "latitude": lat,
                    "latitude_direction": "N",
                    "longitude": lon,
                    "longitude_direction": "E",
                    "time": "2026-08-27T12:00:00",
                    "duration_hours": 6,
                    "steps": 6,
                }
                res = self.client.post("/backtrack", json=payload, headers=headers)
                self.assertEqual(res.status_code, 200)
                data = res.json()
                self.assertEqual(data["observed_location"], {"latitude": lat, "longitude": lon})
                self.assertEqual(data["trajectory"][0]["latitude"], lat)
                self.assertEqual(data["trajectory"][0]["longitude"], lon)

        self.assertEqual(get_environment.await_args_list[0].args, (0.0, 0.0))
        self.assertEqual(get_environment.await_args_list[1].args, (90.0, 180.0))

    def test_11_backtrack_rejection_invalid_inputs(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        base_payload = {
            "latitude": 26.5,
            "latitude_direction": "N",
            "longitude": 51.5,
            "longitude_direction": "E",
            "time": "2026-08-27T12:00:00",
            "duration_hours": 12,
            "steps": 6,
        }

        # 1. More than 10 decimal places must be rejected (422)
        invalid_precision = dict(base_payload, latitude="18.12345678901")
        res = self.client.post("/backtrack", json=invalid_precision, headers=headers)
        self.assertEqual(res.status_code, 422)

        # 2. Negative magnitude in input must be rejected
        negative_lat = dict(base_payload, latitude=-18.5)
        res = self.client.post("/backtrack", json=negative_lat, headers=headers)
        self.assertEqual(res.status_code, 422)

        # 3. Latitude out of range (>90)
        over_lat = dict(base_payload, latitude=90.0000000001)
        res = self.client.post("/backtrack", json=over_lat, headers=headers)
        self.assertEqual(res.status_code, 422)

        # 4. Longitude out of range (>180)
        over_lon = dict(base_payload, longitude=180.0000000001)
        res = self.client.post("/backtrack", json=over_lon, headers=headers)
        self.assertEqual(res.status_code, 422)

        # 5. Non-numeric value
        non_num = dict(base_payload, latitude="invalid_deg")
        res = self.client.post("/backtrack", json=non_num, headers=headers)
        self.assertEqual(res.status_code, 422)

    def test_12_attribution_10_decimal_precision(self):
        login_res = self.client.post(
            "/auth/login",
            data={"username": "admin", "password": "admin123"},
        )
        headers = {"Authorization": f"Bearer {login_res.json()['access_token']}"}

        # 10 decimal places coordinates for attribution
        lat_10 = 26.1234567890
        lon_10 = 51.1234567890

        attr_payload = {
            "source_latitude": lat_10,
            "source_longitude": lon_10,
            "source_time": "2026-08-26T12:00:00",
        }
        res = self.client.post("/attribution", json=attr_payload, headers=headers)
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertEqual(data["estimated_source"]["latitude"], lat_10)
        self.assertEqual(data["estimated_source"]["longitude"], lon_10)

        # Rejection of >10 decimals
        invalid_attr = dict(attr_payload, source_latitude="26.12345678901")
        res_inv = self.client.post("/attribution", json=invalid_attr, headers=headers)
        self.assertEqual(res_inv.status_code, 422)


if __name__ == "__main__":
    unittest.main()

