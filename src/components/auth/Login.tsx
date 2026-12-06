import { useState } from "react";
import type { FormEvent } from "react";

type LoginProps = {
  onLogin: (email: string) => void;
};

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // TODO: replace with real authentication.
    // For now, any input (even empty) lets the user through.
    onLogin(email);
  }

  return (
    <main className="app auth">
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
  );
}
