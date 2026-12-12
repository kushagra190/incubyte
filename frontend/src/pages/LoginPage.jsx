import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getRoleHomePath } from "../context/AuthContext";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { inputClass, primaryButtonClass } from "../utils/ui";

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated, claims } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState("candidate");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const destinationFor = (role) => {
    const requestedPath = location.state?.from?.pathname;
    if (role === "user" && requestedPath?.startsWith("/checkout/")) {
      return requestedPath;
    }
    return getRoleHomePath(role);
  };

  useEffect(() => {
    if (isAuthenticated) {
      navigate(destinationFor(claims?.role), {
        replace: true,
        state: location.state?.from?.state,
      });
    }
  }, [isAuthenticated, claims?.role, location.state, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const account = await login(email, password, accountType);
      navigate(destinationFor(account?.role), {
        replace: true,
        state: location.state?.from?.state,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Login failed, please try again");
    } finally {
      setSubmitting(false);
    }
  };

  const submitGoogleCredential = async (credential) => {
    setSubmitting(true);
    setError(null);
    try {
      const account = await loginWithGoogle(credential);
      navigate(destinationFor(account?.role), {
        replace: true,
        state: location.state?.from?.state,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.detail ?? "Google sign-in failed, please try again");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-line bg-surface p-6 shadow-soft sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-text">Your next night out</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
          Welcome back
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">Sign in to book your next event.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">Sign in as</legend>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["candidate", "Candidate"],
                ["manager", "Event manager"],
              ].map(([value, label]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-primary ${
                    accountType === value
                      ? "border-primary bg-accent-soft text-primary-text"
                      : "border-line text-muted hover:bg-canvas"
                  }`}
                >
                  <input
                    className="sr-only"
                    type="radio"
                    name="loginAccountType"
                    value={value}
                    checked={accountType === value}
                    onChange={() => setAccountType(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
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
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password"
            className={inputClass}
          />
          <button type="submit" disabled={submitting} className={`${primaryButtonClass} w-full`}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="my-5 flex items-center gap-3 text-xs text-muted">
          <span className="h-px flex-1 bg-line" />
          <span>OR</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <GoogleSignInButton onCredential={submitGoogleCredential} disabled={submitting} />
        {error && (
          <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{error}</p>
        )}
        <p className="mt-4 text-sm text-muted">
          No account?{" "}
          <Link to="/register" className="font-medium text-primary-text transition-colors hover:text-ink">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
