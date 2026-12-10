import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { ModuleViewHeader } from "../../Common/ModuleViewHeader";
import { apiRequest } from "../../../services/api";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function AccountDate({ value, fallback = "—" }) {
  if (!value) return fallback;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unknown";
  return <time dateTime={date.toISOString()}>{dateFormatter.format(date)}</time>;
}

export function UserManagementPage() {
  const [accounts, setAccounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const request = new AbortController();

    async function loadAccounts() {
      try {
        const data = await apiRequest("/admin/users", { signal: request.signal });
        if (!Array.isArray(data)) throw new Error("The server returned an invalid account list.");
        if (!request.signal.aborted) setAccounts(data);
      } catch (requestError) {
        if (!request.signal.aborted) {
          setAccounts(null);
          setError(
            requestError instanceof TypeError
              ? "The OilTrace API is unreachable. Try refreshing the account list."
              : requestError.message || "Try refreshing the account list.",
          );
        }
      } finally {
        if (!request.signal.aborted) setLoading(false);
      }
    }

    void loadAccounts();
    return () => request.abort();
  }, [revision]);

  function refresh() {
    setLoading(true);
    setError("");
    setRevision((current) => current + 1);
  }

  return (
    <>
      <ModuleViewHeader
        eyebrow="ADMINISTRATION"
        title="User Management"
        text="View registered accounts, roles, and sign-in history."
        action={
          <button
            type="button"
            className="module-action-secondary"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            {loading ? "Loading accounts…" : "Refresh accounts"}
          </button>
        }
      />

      {error && (
        <div className="accounts-notice" role="alert">
          <strong>Couldn’t load accounts</strong>
          <p>{error}</p>
        </div>
      )}
      {loading && (
        <p className="accounts-status" role="status">
          {accounts ? "Refreshing the account list." : "Loading registered accounts."}
        </p>
      )}

      {accounts && (
        <section className="accounts-directory" aria-labelledby="accounts-title" aria-busy={loading}>
          <h2 id="accounts-title">Registered accounts <span>{accounts.length}</span></h2>
          {accounts.length === 0 ? (
            <p className="accounts-status">No accounts are registered.</p>
          ) : (
            <ul className="accounts-list" role="list">
              {accounts.map((account) => (
                <li className="account-row" key={account.id}>
                  <div className="account-identity">
                    <h3>{account.username}</h3>
                    <span>Account #{account.id}</span>
                  </div>
                  <dl className="account-details">
                    <div>
                      <dt>Role</dt>
                      <dd>{account.is_admin ? "Administrator" : "Member"}</dd>
                    </div>
                    <div>
                      <dt>Sign-in state</dt>
                      <dd>{account.is_logged_in ? "Signed in" : "Signed out"}</dd>
                    </div>
                    <div>
                      <dt>Registered</dt>
                      <dd><AccountDate value={account.created_at} /></dd>
                    </div>
                    <div>
                      <dt>Last sign-in</dt>
                      <dd><AccountDate value={account.last_login} fallback="Never" /></dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
