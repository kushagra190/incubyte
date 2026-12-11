import { useEffect, useRef } from "react";

export default function GoogleSignInButton({ onCredential, disabled }) {
  const containerRef = useRef(null);
  const onCredentialRef = useRef(onCredential);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId || !containerRef.current) return undefined;

    let script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    const handleLoad = () => {
      if (!window.google?.accounts?.id || !containerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => onCredentialRef.current(credential),
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        shape: "rectangular",
        text: "continue_with",
        width: 360,
      });
    };

    if (!script) {
      script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.addEventListener("load", handleLoad);
      document.head.appendChild(script);
    } else if (window.google?.accounts?.id) {
      handleLoad();
    } else {
      script.addEventListener("load", handleLoad);
    }

    return () => {
      script?.removeEventListener("load", handleLoad);
      if (containerRef.current) containerRef.current.replaceChildren();
    };
  }, [clientId]);

  if (!clientId) {
    return (
      <p className="rounded-lg border border-white/10 px-3 py-3 text-center text-xs text-slate-400">
        Google sign-in needs a Web client ID. Configure VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID.
      </p>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-disabled={disabled}
      className={`flex min-h-10 justify-center ${disabled ? "pointer-events-none opacity-50" : ""}`}
    />
  );
}
