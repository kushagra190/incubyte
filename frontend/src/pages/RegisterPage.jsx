import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import TermsAcceptanceField from "../components/TermsAcceptanceField";
import { Button, Input, Toast } from "../components/ui";
import { useAuth, getRoleHomePath } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/format";

const passwordRequirementsError =
  "Use at least 8 characters, including a letter and a number.";
const passwordMismatchError = "Passwords do not match.";
const termsRequiredError =
  "You must accept the Terms & Conditions to continue.";

export default function RegisterPage() {
  const { register, isAuthenticated, claims } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accountType, setAccountType] = useState("candidate");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(null);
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
    if (!termsAccepted) {
      setTermsError(termsRequiredError);
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError(passwordRequirementsError);
      return;
    }
    if (password !== confirm) {
      setError(passwordMismatchError);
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
      setError(getApiErrorMessage(requestError, "Registration failed, please try again"));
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
      image="/posters/workshop.jpg"
      imageAlt="Local poster artwork for a creative workshop"
      eyebrow="Create a Riwayaat account"
      title="Join Riwayaat"
      description="Book events as a candidate, or request access to manage listings."
    >
      {managerPending ? (
        <Toast variant="pending" className="mt-6">
          <h2 className="font-semibold">Manager access requested</h2>
          <p className="mt-2 leading-6">
            Your request is waiting for admin approval. You can sign in as an
            event manager once it is approved.
          </p>
          <Link
            to="/login"
            className="mt-4 inline-flex font-semibold text-content-primary hover:text-accent-hover"
          >
            Go to sign in
          </Link>
        </Toast>
      ) : (
        <form
          onSubmit={submit}
          onInvalidCapture={handleInvalid}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !termsAccepted &&
              event.target.name !== "accountType" &&
              event.target.name !== "terms_accepted"
            ) {
              event.preventDefault();
              setTermsError(termsRequiredError);
            }
          }}
          className="mt-6 grid gap-4"
        >
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-content-primary">
              Account type
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["candidate", "Candidate", "Browse and book events"],
                ["manager", "Event manager", "Request listing access"],
              ].map(([value, label, description]) => (
                <label
                  key={value}
                  className={`cursor-pointer rounded-control border p-3 transition-colors focus-within:ring-2 focus-within:ring-accent ${
                    accountType === value
                      ? "border-accent bg-accent-soft"
                      : "border-border hover:bg-surface-raised"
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
                  <span className="block text-sm font-semibold text-content-primary">
                    {label}
                  </span>
                  <span className="mt-1 block text-xs leading-5 text-content-secondary">
                    {description}
                  </span>
                </label>
              ))}
            </div>
            {accountType === "manager" && (
              <p className="mt-2 text-xs leading-5 text-content-secondary">
                Manager access starts after an administrator approves your request.
              </p>
            )}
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
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError(null);
            }}
            hint="At least 8 characters, including a letter and a number."
            error={error === passwordRequirementsError ? error : undefined}
          />
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value);
              setError(null);
            }}
            error={error === passwordMismatchError ? error : undefined}
          />
          {error &&
            error !== passwordRequirementsError &&
            error !== passwordMismatchError && (
            <Toast variant="danger">{error}</Toast>
            )}
          <TermsAcceptanceField
            id="register-terms-accepted"
            checked={termsAccepted}
            error={termsError}
            onChange={(event) => {
              setTermsAccepted(event.target.checked);
              if (event.target.checked) setTermsError(null);
            }}
          />
          <Button
            type="submit"
            size="lg"
            loading={submitting}
            disabled={!termsAccepted}
            className="w-full"
          >
            Create account
          </Button>
        </form>
      )}
      <p className="mt-5 text-sm text-content-secondary">
        Already registered?{" "}
        <Link
          to="/login"
          className="font-semibold text-content-primary hover:text-accent-hover"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
