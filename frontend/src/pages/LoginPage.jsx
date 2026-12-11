import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { inputClass, primaryButtonClass } from "../utils/ui";

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(location.state?.from?.pathname ?? "/", {
        replace: true,
        state: location.state?.from?.state,
      });
    }
  }, [isAuthenticated, location.state, navigate]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate(location.state?.from?.pathname ?? "/", {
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
      await loginWithGoogle(credential);
      navigate(location.state?.from?.pathname ?? "/", {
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
    <main className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="rounded-3xl border border-white/10 bg-white/5 p-8 shadow-velvet backdrop-blur">
        <h1 className="bg-gradient-to-r from-indigo-300 via-violet-300 to-purple-300 bg-clip-text text-2xl font-bold text-transparent">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-slate-400">Sign in to book your next event.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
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
        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          <span>OR</span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <GoogleSignInButton onCredential={submitGoogleCredential} disabled={submitting} />
        {error && (
          <p className="mt-3 rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>
        )}
        <p className="mt-4 text-sm text-slate-400">
          No account?{" "}
          <Link to="/register" className="text-violet-300 transition hover:text-violet-200">
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}
