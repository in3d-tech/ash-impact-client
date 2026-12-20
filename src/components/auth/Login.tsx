import { useState } from "react";
import type { FormEvent } from "react";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import { authApi } from "../../api/auth";
import type { User } from "../../api/auth";
import "../../landing/landing.css";
import "./login-styles.css";

export type { Role, User } from "../../api/auth";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

type Mode = "login" | "signup";

type LoginProps = {
  onLogin: (user: User) => void;
  onBack: () => void;
};

const BackArrow = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path
      d="M15 18l-6-6 6-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function GoogleButtonView({
  onClick,
  busy,
  disabled,
}: {
  onClick: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="btn-google"
      onClick={onClick}
      disabled={busy || disabled}
    >
      <GoogleIcon />
      <span>{busy ? "Signing in…" : "Continue with Google"}</span>
    </button>
  );
}

// Only rendered inside <GoogleOAuthProvider> (the hook requires it)
function GoogleButton({
  onLogin,
  onError,
  disabled,
}: {
  onLogin: (user: User) => void;
  onError: (m: string | null) => void;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const start = useGoogleLogin({
    onSuccess: async (token) => {
      try {
        // The server checks this token with Google, then finds or creates the user.
        onLogin(await authApi.google(token.access_token));
      } catch (e) {
        onError((e as Error).message);
        setBusy(false);
      }
    },
    onError: () => {
      onError("Google sign-in failed. Please try again.");
      setBusy(false);
    },
    // user closed the popup: just reset, no error
    onNonOAuthError: () => setBusy(false),
  });

  return (
    <GoogleButtonView
      busy={busy}
      disabled={disabled}
      onClick={() => {
        onError(null);
        setBusy(true);
        start();
      }}
    />
  );
}

export default function Login({ onLogin, onBack }: LoginProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const isSignup = mode === "signup";

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setPassword("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = isSignup
        ? await authApi.signup({ firstName, lastName, email, phone, password })
        : await authApi.login(email, password);
      onLogin(user);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="lv login-page">
      <main className="app auth login-card">
        <button type="button" className="auth-back" onClick={onBack}>
          <BackArrow />
          <span>Back to home</span>
        </button>
        <header className="app-header">
          <h1 className="app-title">{isSignup ? "Create your account" : "Log in"}</h1>
          <p className="app-subtitle">
            {isSignup
              ? "Sign up to start creating and watching training videos."
              : "Sign in to create and view your training videos."}
          </p>
        </header>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <div className="field-row">
              <div className="field">
                <label htmlFor="firstName">First name</label>
                <input
                  id="firstName"
                  type="text"
                  required
                  maxLength={50}
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="lastName">Last name</label>
                <input
                  id="lastName"
                  type="text"
                  required
                  maxLength={50}
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {isSignup && (
            <div className="field">
              <label htmlFor="phone">Phone number</label>
              <input
                id="phone"
                type="tel"
                required
                autoComplete="tel"
                inputMode="tel"
                placeholder="050-123-4567 or +1 415 555 0132"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={isSignup ? 8 : undefined}
              maxLength={72}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "At least 8 characters" : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn auth-submit" disabled={busy}>
            {busy
              ? isSignup
                ? "Creating account…"
                : "Logging in…"
              : isSignup
                ? "Create account"
                : "Log in"}
          </button>

          <div className="auth-divider" role="separator">
            <span>or</span>
          </div>

          {GOOGLE_CLIENT_ID ? (
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <GoogleButton onLogin={onLogin} onError={setError} disabled={busy} />
            </GoogleOAuthProvider>
          ) : (
            <GoogleButtonView
              onClick={() =>
                setError("Google sign-in isn't set up yet. Use your email above.")
              }
            />
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "New here?"}{" "}
            <button
              type="button"
              className="link-btn"
              onClick={() => switchMode(isSignup ? "login" : "signup")}
            >
              {isSignup ? "Log in" : "Create an account"}
            </button>
          </p>

          {!isSignup && (
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                // TODO: hook up password reset (needs an email provider)
              }}
            >
              Forgot password?
            </button>
          )}
        </form>
      </main>
    </div>
  );
}
