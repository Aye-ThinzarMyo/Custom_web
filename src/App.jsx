import { useEffect, useState } from "react";
import ChatRoot from "./ChatRoot.jsx";

const HOST = import.meta.env.VITE_CHAT_HOST;
const SITE = import.meta.env.VITE_CHAT_SITE_KEY;

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
console.log("hi")
  useEffect(() => {
    fetch("/api/me")
      .then((r) => (r.ok ? r.json() : null))
      .then(setUser, () => setUser(null));
  }, []);

  if (!HOST || !SITE) {
    return (
      <main className="page">
        <h1>Setup needed</h1>
        <p>Copy <code>.env.example</code> to <code>.env</code>, set the chat host and site key, then restart.</p>
      </main>
    );
  }
  if (user === undefined) return null;

  const logout = async () => {
    await fetch("/api/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <main className="page">
      <h1>Custom chat UI test</h1>
      {user ? (
        <>
          <p>
            Signed in as <strong>{user.name}</strong>{" "}
            <button type="button" onClick={logout}>Log out</button>
          </p>
          <p className="hint">
            {user.signed
              ? "Signed identity: the server vouches for this name."
              : "No identity key set: the name is sent as an anonymous visitor's display name."}
          </p>
          {/* key: a different account gets a brand new chat client */}
          <ChatRoot key={user.id} user={user} host={HOST} site={SITE} />
        </>
      ) : (
        <Login onLogin={setUser} />
      )}
    </main>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState("yuu ko");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const r = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await r.json();
    if (r.ok) onLogin(data);
    else setError(data.message);
  };

  return (
    <form className="login" onSubmit={submit}>
      <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} /></label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button type="submit">Log in</button>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="hint">Demo accounts: "yuu ko" or "min min", password demo123</p>
    </form>
  );
}
