import { useCallback, useMemo } from "react";
import { ChatProvider } from "@octovoz/chat-react";
import CustomChat from "./CustomChat.jsx";

export default function ChatRoot({ user, host, site }) {
  // Each account keeps its own visitor token, so one account can never resume
  // another's chat (or an older nameless one from the default UI test).
  const storage = useMemo(() => {
    const k = (key) => `${user.id}:${key}`;
    return {
      get: (key) => localStorage.getItem(k(key)),
      set: (key, value) => localStorage.setItem(k(key), value),
      remove: (key) => localStorage.removeItem(k(key)),
    };
  }, [user.id]);

  // Must be a stable function. It throws on failure so a signed-in user is
  // never silently downgraded to an anonymous visitor.
  const identity = useCallback(async () => {
    const r = await fetch("/api/chat-identity", { cache: "no-store" });
    if (!r.ok) throw new Error("Could not get the chat identity");
    return (await r.json()).identity;
  }, []);

  return (
    <ChatProvider
      host={host}
      site={site}
      name={user.name}
      identity={user.signed ? identity : null}
      storage={storage}
      unstyled
    >
      <CustomChat userName={user.name} />
    </ChatProvider>
  );
}
