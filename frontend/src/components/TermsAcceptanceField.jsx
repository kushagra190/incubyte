const termsText = "I agree to the Terms & Conditions and Privacy Policy";

export default function TermsAcceptanceField({
  id,
  checked,
  onChange,
  error,
}) {
  const errorId = `${id}-error`;

  return (
    <div className="grid gap-1">
      <div className="flex items-start gap-3">
        <input
          id={id}
          name="terms_accepted"
          type="checkbox"
          required
          checked={checked}
          onChange={onChange}
          aria-label={termsText}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className="mt-1 h-4 w-4 shrink-0 rounded border-border bg-surface accent-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
        <div className="text-sm leading-6 text-content-secondary">
          <label htmlFor={id} className="cursor-pointer">
            I agree to the{" "}
          </label>
          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-content-primary underline decoration-border underline-offset-4 hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Terms &amp; Conditions
          </a>
          {" and "}
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-content-primary underline decoration-border underline-offset-4 hover:text-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Privacy Policy
          </a>
        </div>
      </div>
      {error && (
        <p id={errorId} role="alert" className="ml-7 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
