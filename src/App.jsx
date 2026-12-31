import ChatRoot from "./ChatRoot.jsx";

const HOST = "https://cpbxapi.agbisp.net";
const SITE = "fGoMziBYHP7y1nsEjTxofGPw";

export default function App() {
  if (!HOST || !SITE) {
    return (
      <p className="config-hint">
        Set VITE_CHAT_HOST and VITE_CHAT_SITE_KEY in .env, then restart the dev server.
      </p>
    );
  }

  // Only the floating chat bubble — no login form.
  return <ChatRoot host={HOST} site={SITE} />;
}
