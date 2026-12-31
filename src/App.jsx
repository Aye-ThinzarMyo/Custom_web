import { useEffect, useState } from "react";
import ChatRoot from "./ChatRoot.jsx";

const HOST = import.meta.env.VITE_CHAT_HOST || "https://cpbxapi.agbisp.net";
const SITE = import.meta.env.VITE_CHAT_SITE_KEY || "fGoMziBYHP7y1nsEjTxofGPw";

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setUser, () => setUser(null));
  }, []);

  if (!HOST || !SITE) {
    return (
      <main className="page">
        <section className="hero-card">
          <h1>Setup needed</h1>
          <p className="hint">Set VITE_CHAT_HOST and VITE_CHAT_SITE_KEY in .env, then restart the dev server.</p>
        </section>
      </main>
    );
  }
  if (user === undefined) return null;

  const logout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setUser(null);
  };

  const openChat = () => document.querySelector(".chat .launcher")?.click();

  return (
    <main className="page">
      <nav className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">O</span>
          <span>OctoVoz <em>Custom UI</em></span>
        </div>
        {user && (
          <div className="user-menu">
            <span className="user-pill">
              <i className="user-dot" />
              {user.name}
            </span>
            <button type="button" className="ghost-btn" onClick={logout}>Log out</button>
          </div>
        )}
      </nav>

      {user ? (
        <section className="hero-card">
          <span className="eyebrow">Custom chat bubble UI</span>
          <h1>Chat with support, your way.</h1>
          <p className="lead">
            Signed in as <strong>{user.name}</strong>. Open the floating chat bubble in the bottom-right corner
            to send messages, reply to specific bubbles, and share files.
          </p>

          <div className="cta-row">
            <button type="button" className="cta-btn" onClick={openChat}>Open chat bubble</button>
            <span className="cta-hint">or click the bubble at the bottom right ↘</span>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <span className="feature-icon" aria-hidden="true">💬</span>
              <h3>Send &amp; get replies</h3>
              <p>Type a message and press <kbd>Enter</kbd>, or pick a quick-start topic. Agent replies arrive live.</p>
            </div>
            <div className="feature-card">
              <span className="feature-icon" aria-hidden="true">↩️</span>
              <h3>Reply to a bubble</h3>
              <p>Hover (or double-click) any message and tap <strong>Reply</strong> to quote it. Tap a quote to jump to it.</p>
            </div>
            <div className="feature-card">
              <span className="feature-icon" aria-hidden="true">📎</span>
              <h3>Files &amp; unread badge</h3>
              <p>Attach, paste, or drop files. Close the panel to get a badge when an agent replies.</p>
            </div>
          </div>

          <p className="hint">
            {user.signed
              ? "Signed identity: your server vouches for this name."
              : "No CHAT_IDENTITY_KEY set: your name is sent as an anonymous visitor's display name."}
          </p>

          {/* key: a different account gets a brand new chat client */}
          <ChatRoot key={user.id} user={user} host={HOST} site={SITE} />
        </section>
      ) : (
        <Login onLogin={setUser} />
      )}
    </main>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState("yuu ko");
  const [password, setPassword] = useState("demo123");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fill = (name) => {
    setUsername(name);
    setPassword("demo123");
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await r.json();
      if (r.ok) onLogin(data);
      else setError(data.message);
    } catch {
      setError("Could not reach the login server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="login-card">
      <div className="login-logo" aria-hidden="true">💬</div>
      <h1>Sign in to test chat</h1>
      <p className="hint">Try the custom chat bubble UI with a demo account.</p>

      <div className="account-pills" role="group" aria-label="Demo accounts">
        {["yuu ko", "min min"].map((name) => (
          <button
            key={name}
            type="button"
            className={`account-pill ${username === name ? "account-pill--active" : ""}`}
            onClick={() => fill(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <form className="login" onSubmit={submit}>
        <label>
          Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        <button type="submit" className="cta-btn" disabled={busy}>{busy ? "Signing in…" : "Log in"}</button>
        {error && <p className="error" role="alert">{error}</p>}
        <p className="hint center">Demo accounts: <strong>yuu ko</strong> or <strong>min min</strong>, password <code>demo123</code></p>
      </form>
    </section>
  );
}
