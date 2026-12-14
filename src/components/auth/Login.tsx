import { useState } from "react";
import type { FormEvent } from "react";
import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import "../../landing/landing.css";
import "./login-styles.css";
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

// TEMPORARY: until real roles come from your auth, the user picks one after logging in.
export type Role = "admin" | "user";

type LoginProps = {
  onLogin: (email: string, role: Role) => void;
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

const ROLE_OPTIONS: { role: Role; title: string; text: string }[] = [
  {
    role: "admin",
    title: "Log in as admin",
    text: "Create training videos, manage the library and see users.",
  },
  {
    role: "user",
    title: "Log in as non-admin",
    text: "Browse, buy and watch courses.",
  },
];

// TEMPORARY step shown after Log in / Google. Remove once roles come from the server.
function RolePicker({
  email,
  onPick,
  onBack,
}: {
  email: string;
  onPick: (role: Role) => void;
  onBack: () => void;
}) {
  return (
    <div className="lv login-page">
      <main className="app auth login-card">
        <button type="button" className="auth-back" onClick={onBack}>
          <BackArrow />
          <span>Back to log in</span>
        </button>

        <header className="app-header">
          <h1 className="app-title">Choose a view</h1>
          <p className="app-subtitle">
            {email ? (
              <>
                Signed in as <strong>{email}</strong>.
              </>
            ) : (
              "Pick which dashboard to open."
            )}
          </p>
        </header>

        <div className="temp-notice" role="note">
          <span className="temp-badge">Temporary</span>
          <p>
            This choice is only here for testing. Later your role will come from
            your account automatically and this step will be removed.
          </p>
        </div>

        <div className="role-options">
          {ROLE_OPTIONS.map((o) => (
            <button
              key={o.role}
              type="button"
              className="role-option"
              onClick={() => onPick(o.role)}
            >
              <span className="role-option-title">{o.title}</span>
              <span className="role-option-text">{o.text}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}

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
}: {
  onClick: () => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      className="btn-google"
      onClick={onClick}
      disabled={busy}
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
}: {
  onLogin: (email: string) => void;
  onError: (m: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);

  const start = useGoogleLogin({
    onSuccess: async (token) => {
      try {
        const res = await fetch(
          "https://www.googleapis.com/oauth2/v3/userinfo",
          {
            headers: { Authorization: `Bearer ${token.access_token}` },
          },
        );
        if (!res.ok) throw new Error();
        const info = await res.json();
        onLogin(info.email ?? "");
      } catch {
        onError("Couldn't read your Google account. Please try again.");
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
      onClick={() => {
        onError(null);
        setBusy(true);
        start();
      }}
    />
  );
}

export default function Login({ onLogin, onBack }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Set after a successful login; shows the (temporary) admin / non-admin choice
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // TODO: replace with real authentication.
    // For now, any input (even empty) lets the user through.
    setPendingEmail(email);
  }

  if (pendingEmail !== null) {
    return (
      <RolePicker
        email={pendingEmail}
        onBack={() => setPendingEmail(null)}
        onPick={(role) => onLogin(pendingEmail, role)}
      />
    );
  }

  return (
    <div className="lv login-page">
      <main className="app auth login-card">
        <button type="button" className="auth-back" onClick={onBack}>
          <BackArrow />
          <span>Back to home</span>
        </button>
        <header className="app-header">
          <h1 className="app-title">Log in</h1>
          <p className="app-subtitle">
            Sign in to create and view your training videos.
          </p>
        </header>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn auth-submit">
            Log in
          </button>

          <div className="auth-divider" role="separator">
            <span>or</span>
          </div>

          {GOOGLE_CLIENT_ID ? (
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
              <GoogleButton onLogin={setPendingEmail} onError={setError} />
            </GoogleOAuthProvider>
          ) : (
            <GoogleButtonView
              onClick={() =>
                setError("Google sign-in isn't set up yet. Use Log in above.")
              }
            />
          )}

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          <button
            type="button"
            className="link-btn"
            onClick={() => {
              // TODO: hook up password reset
            }}
          >
            Forgot password?
          </button>
        </form>
      </main>
    </div>
  );
}
