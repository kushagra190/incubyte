import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoleHomePath } from "../context/AuthContext";
import { inputClass, primaryButtonClass } from "../utils/ui";

export default function RegisterPage() {
  const { register, isAuthenticated, claims } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accountType, setAccountType] = useState("candidate");
  const [error, setError] = useState(null);
  const [managerPending, setManagerPending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(getRoleHomePath(claims?.role), { replace: true });
    }
  }, [isAuthenticated, claims?.role, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setSubmitting(true);
    try {
      const result = await register(email, password, accountType);
      if (result.managerPending) {
        setManagerPending(true);
      } else {
        navigate(result.homePath ?? "/dashboard", { replace: true });
      }
    } catch (requestError) {
      const data = requestError.response?.data;
      const first = data?.errors?.[0];
      setError(first ? first.message : data?.detail ?? "Registration failed, please try again");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-text">A night to remember</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Passwords need 8+ characters with a letter and a digit.
        </p>
        {managerPending ? (
          <div role="status" className="mt-6 rounded-xl border border-line bg-secondary p-4">
            <h2 className="font-semibold text-ink">Manager access requested</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Your request is waiting for admin approval. You can sign in as an event manager once it is approved.
            </p>
            <Link to="/login" className="mt-4 inline-flex font-semibold text-primary-text hover:text-ink">
              Go to sign in
            </Link>
          </div>
        ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">I’m joining as</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["candidate", "Candidate", "Browse and book events"],
                ["manager", "Event manager", "Create and manage events"],
              ].map(([value, label, description]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary ${
                    accountType === value
                      ? "border-primary bg-accent-soft"
                      : "border-line bg-surface hover:bg-canvas"
                  }`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="accountType"
                    value={value}
                    checked={accountType === value}
                    onChange={() => setAccountType(value)}
                  />
                  <span className="block text-sm font-semibold text-ink">{label}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted">{description}</span>
                </label>
              ))}
            </div>
            {accountType === "manager" && (
              <p className="mt-2 text-xs leading-5 text-muted">
                Manager tools are enabled after an administrator approves your request.
              </p>
            )}
          </fieldset>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Email"
            className={inputClass}
          />
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className={inputClass}
          />
          <input
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Confirm password"
            className={inputClass}
          />
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>
          )}
          <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        )}
        <p className="mt-4 text-sm text-muted">
          Already registered?{" "}
          <Link to="/login" className="font-medium text-primary-text transition-colors hover:text-ink">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
