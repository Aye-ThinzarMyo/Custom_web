import { useCallback, useMemo } from "react";
import { ChatProvider } from "@octovoz/chat-react";
import CustomChat from "./CustomChat.jsx";

// Works with no login: visitors chat anonymously and their conversation history
// resumes from this browser's localStorage. Pass `user` ({ id, name, signed })
// optionally when embedding on a site that already has its own signed-in user.
export default function ChatRoot({ host, site, user = null, visitorName }) {
  const storage = useMemo(() => {
    if (!user?.id) return undefined; // chat-core defaults to localStorage
    const k = (key) => `${user.id}:${key}`;
    return {
      get: (key) => localStorage.getItem(k(key)),
      set: (key, value) => localStorage.setItem(k(key), value),
      remove: (key) => localStorage.removeItem(k(key)),
    };
  }, [user?.id]);

  // Only used if a signed-in user object with `signed: true` is passed in
  const identity = useCallback(async () => {
    const r = await fetch("/api/chat-identity", { cache: "no-store" });
    if (!r.ok) throw new Error("Could not get the chat identity");
    return (await r.json()).identity;
  }, []);

  const displayName = user?.name || visitorName || undefined;

  return (
    <ChatProvider
      host={host}
      site={site}
      name={displayName}
      identity={user?.signed ? identity : null}
      storage={storage}
      unstyled
    >
      <CustomChat userName={displayName || null} />
    </ChatProvider>
  );
}
