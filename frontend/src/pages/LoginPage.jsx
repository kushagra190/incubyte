import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import GoogleSignInButton from "../components/GoogleSignInButton";
import TermsAcceptanceField from "../components/TermsAcceptanceField";
import { Button, Input, Toast } from "../components/ui";
import { useAuth, getRoleHomePath } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/format";

const termsRequiredError =
  "You must accept the Terms & Conditions to continue.";

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated, claims } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState("candidate");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(null);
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
    if (!termsAccepted) {
      setTermsError(termsRequiredError);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const account = await login(email, password, accountType, true);
      navigate(destinationFor(account?.role), {
        replace: true,
        state: location.state?.from?.state,
      });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Login failed, please try again"));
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
      setError(
        getApiErrorMessage(requestError, "Google sign-in failed, please try again")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleInvalid = (event) => {
    if (event.target.name === "terms_accepted") {
      setTermsError(termsRequiredError);
    }
  };

  return (
    <AuthLayout
      image="/posters/music.jpg"
      imageAlt="Local poster artwork for a live music event"
      eyebrow="Riwayaat account"
      title="Welcome back"
      description="Sign in to book tickets and manage your events."
    >
      {error && <Toast variant="danger" className="mt-5">{error}</Toast>}
      <form onSubmit={submit} onInvalidCapture={handleInvalid} className="mt-6 grid gap-4">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-content-primary">
            Sign in as
          </legend>
          <div className="grid grid-cols-2 gap-2">
            {[
              ["candidate", "Candidate"],
              ["manager", "Event manager"],
            ].map(([value, label]) => (
              <label
                key={value}
                className={`cursor-pointer rounded-control border px-3 py-3 text-center text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-accent ${
                  accountType === value
                    ? "border-accent bg-accent-soft text-content-primary"
                    : "border-border text-content-secondary hover:bg-surface-raised"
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
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <TermsAcceptanceField
          id="login-terms-accepted"
          checked={termsAccepted}
          error={termsError}
          onChange={(event) => {
            setTermsAccepted(event.target.checked);
            if (event.target.checked) setTermsError(null);
          }}
        />
        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-content-muted">
        <span className="h-px flex-1 bg-border" />
        <span>OR</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <GoogleSignInButton
        onCredential={submitGoogleCredential}
        disabled={submitting}
      />
      <p className="mt-3 text-center text-xs leading-5 text-content-secondary">
        By continuing with Google you agree to our{" "}
        <a
          href="/terms"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-content-primary"
        >
          Terms &amp; Conditions
        </a>
        {" and "}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-content-primary"
        >
          Privacy Policy
        </a>
        .
      </p>
      <p className="mt-5 text-sm text-content-secondary">
        No account?{" "}
        <Link
          to="/register"
          className="font-semibold text-content-primary hover:text-accent-hover"
        >
          Create one
        </Link>
      </p>
    </AuthLayout>
  );
}
