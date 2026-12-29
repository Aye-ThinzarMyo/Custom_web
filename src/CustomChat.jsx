// The whole chat UI is ours: only the package's hooks are used.
import { useEffect, useRef, useState } from "react";
import { useChat, useChatStatus, useConversation, useConversations } from "@octovoz/chat-react";

export default function CustomChat({ userName }) {
  const { open, setOpen, unread } = useChatStatus();

  return (
    <div className="chat">
      {/* stays mounted when closed, so the draft and conversation are kept */}
      <ChatPanel userName={userName} open={open} onClose={() => setOpen(false)} />
      <button
        type="button"
        className="launcher"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Open chat"}
      >
        {open ? "✕" : "💬"}
        {!open && unread > 0 && <span className="badge">{unread > 9 ? "9+" : unread}</span>}
      </button>
    </div>
  );
}

function ChatPanel({ userName, open, onClose }) {
  const { client, config, configError } = useChat();
  const { online, connection } = useChatStatus();
  const list = useConversations();
  const [currentId, setCurrentId] = useState(null);
  const [fresh, setFresh] = useState(false); // user chose "new conversation"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const conv = useConversation(currentId);
  const end = useRef(null);

  // open the latest conversation by default
  useEffect(() => {
    if (!currentId && !fresh && list.items[0]) setCurrentId(list.items[0].id);
  }, [currentId, fresh, list.items]);

  const count = conv.messages.length + conv.pending.length;
  useEffect(() => {
    if (!open) return;
    end.current?.scrollIntoView({ block: "end" });
    if (currentId && !conv.loading) conv.markRead();
  }, [open, count, currentId, conv.loading]); // eslint-disable-line react-hooks/exhaustive-deps

  // returns true when sent, so the composer knows whether to keep the draft
  const send = async ({ text, file }) => {
    setError(null);
    setBusy(true);
    let inConversation = Boolean(currentId);
    try {
      if (currentId) {
        await conv.send({ text, file });
      } else {
        // the first message creates the visitor and the conversation
        const c = await client.startConversation(text || file.name);
        inConversation = true;
        setFresh(false);
        setCurrentId(c.id);
        if (file) await client.conversation(c.id).send({ file });
        list.refresh();
      }
      return true;
    } catch (e) {
      setError(e);
      // a failed message inside a conversation is shown as a bubble with Retry
      return inConversation;
    } finally {
      setBusy(false);
    }
  };

  const ended = Boolean(currentId) && !conv.loading && !conv.canReply && conv.messages.length > 0;
  const problem = configError || error || conv.error;

  return (
    <section className="panel" hidden={!open} aria-label="Chat">
      <header>
        <div>
          <strong>{config?.title || config?.name || "Chat"}</strong>
          <small>
            {online ? "Online" : "We'll reply as soon as we can"}
            {connection === "open" ? " · live" : ""}
          </small>
        </div>
        <button type="button" onClick={onClose} aria-label="Close">✕</button>
      </header>

      <div className="messages" role="log" aria-live="polite">
        {conv.hasOlder && (
          <button type="button" className="link" onClick={conv.loadOlder}>Earlier messages</button>
        )}
        {!currentId && <p className="empty">Hi {userName}, how can we help?</p>}
        {conv.messages.map((m) => (
          <Bubble
            key={m.id}
            mine={m.from === "visitor"}
            sender={m.from === "visitor" ? userName : m.agent?.name || (m.from === "bot" ? "Bot" : "Support")}
            text={m.text}
            files={m.files}
            meta={new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          />
        ))}
        {conv.pending.map((p) => (
          <Bubble
            key={p.echoId}
            mine
            sender={userName}
            text={p.text || `📎 ${p.fileName}`}
            failed={p.failed}
            meta={
              !p.failed ? "Sending…" : (
                <>
                  Not sent.{" "}
                  {p.text && (
                    <button type="button" className="link" onClick={() => { conv.dismiss(p.echoId); send({ text: p.text }); }}>Retry</button>
                  )}{" "}
                  <button type="button" className="link" onClick={() => conv.dismiss(p.echoId)}>Remove</button>
                </>
              )
            }
          />
        ))}
        <div ref={end} />
      </div>

      {problem && <p className="error" role="alert">{problem.type ? `${problem.type}: ` : ""}{problem.message}</p>}

      {ended ? (
        <p className="ended">
          This conversation has ended.{" "}
          <button type="button" className="link" onClick={() => { setCurrentId(null); setFresh(true); }}>Start a new one</button>
        </p>
      ) : (
        <Composer
          busy={busy}
          maxBytes={config?.files?.maxBytes}
          onSend={send}
          onTyping={currentId ? conv.typing : undefined}
        />
      )}
    </section>
  );
}

function Bubble({ mine, sender, text, files = [], meta, failed }) {
  return (
    <div className={`row ${mine ? "mine" : "theirs"}`}>
      <span className="avatar" aria-hidden="true">{sender.slice(0, 1).toUpperCase()}</span>
      <div>
        <span className="sender">{sender}</span>
        <div className={`bubble ${failed ? "failed" : ""}`}>
          {text}
          {files.map((f) => (
            <a key={f.id} href={f.url} target="_blank" rel="noopener noreferrer">
              {f.thumbUrl ? <img src={f.thumbUrl} alt={f.name} /> : `📎 ${f.name}`}
            </a>
          ))}
        </div>
        <small>{meta}</small>
      </div>
    </div>
  );
}

function Composer({ busy, maxBytes, onSend, onTyping }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const input = useRef(null);
  const idle = useRef(null);
  const lastTyping = useRef(0);

  const stopTyping = () => {
    clearTimeout(idle.current);
    if (lastTyping.current) onTyping?.(false);
    lastTyping.current = 0;
  };
  useEffect(() => () => clearTimeout(idle.current), []);

  const change = (e) => {
    setText(e.target.value);
    if (!e.target.value) return stopTyping();
    if (onTyping && Date.now() - lastTyping.current > 3000) {
      onTyping(true);
      lastTyping.current = Date.now();
    }
    clearTimeout(idle.current);
    idle.current = setTimeout(stopTyping, 3000);
  };

  const pick = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (maxBytes && f.size > maxBytes) return setFileError("That file is too large.");
    setFileError("");
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (busy || (!t && !file)) return;
    stopTyping();
    setText("");
    setFile(null);
    const sent = await onSend({ text: t || undefined, file: file ?? undefined });
    if (!sent) { setText(t); setFile(file); }
  };

  return (
    <form className="composer" onSubmit={submit}>
      {fileError && <p className="error">{fileError}</p>}
      {file && (
        <p className="attached">📎 {file.name} <button type="button" className="link" onClick={() => setFile(null)}>Remove</button></p>
      )}
      <div>
        <input ref={input} type="file" hidden onChange={pick} />
        <button type="button" onClick={() => input.current.click()} aria-label="Attach a file">📎</button>
        <textarea
          rows={1}
          value={text}
          maxLength={4000}
          placeholder="Type a message…"
          aria-label="Message"
          onChange={change}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }}
        />
        <button type="submit" disabled={busy || (!text.trim() && !file)}>{busy ? "…" : "Send"}</button>
      </div>
    </form>
  );
}
