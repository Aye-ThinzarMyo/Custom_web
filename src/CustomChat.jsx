// The whole chat UI is ours: only the package's hooks are used.
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useChat, useChatStatus, useConversation, useConversations } from "@octovoz/chat-react";

const cx = (...parts) => parts.filter(Boolean).join(" ");

/* ---------------------------------- Icons --------------------------------- */
const svg = (children, size = 20, viewBox = "0 0 24 24") => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

const ChatBubbleIcon = ({ size = 26 }) => svg(<><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" strokeWidth={2.6} /></>, size);
const CloseIcon = ({ size = 20 }) => svg(<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>, size);
const SendIcon = ({ size = 20 }) => svg(<><path d="M22 2 11 13" /><path d="m22 2-7 20-4-9-9-4Z" /></>, size);
const ClipIcon = ({ size = 20 }) => svg(<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />, size);
const ReplyIcon = ({ size = 16 }) => svg(<><path d="m9 17-5-5 5-5" /><path d="M4 12h10a6 6 0 0 1 6 6v1" /></>, size);
const CheckIcon = ({ size = 14 }) => svg(<path d="M20 6 9 17l-5-5" />, size);
const DoubleCheckIcon = ({ size = 15 }) => svg(<><path d="M18 6 7 17l-5-5" /><path d="m22 10-7.5 7.5L13 16" /></>, size);
const CopyIcon = ({ size = 15 }) => svg(<><rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></>, size);
const EditIcon = ({ size = 19 }) => svg(<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" /></>, size);
const HistoryIcon = ({ size = 19 }) => svg(<><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" /></>, size);
const ArrowLeftIcon = ({ size = 20 }) => svg(<><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></>, size);
const ChevronRightIcon = ({ size = 16 }) => svg(<path d="m9 18 6-6-6-6" />, size);
const FileIcon = ({ size = 20 }) => svg(<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></>, size);
const HeadsetIcon = ({ size = 22 }) => svg(<><path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 0 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" /><path d="M21 16v2a4 4 0 0 1-4 4h-5" /></>, size);
const BotIcon = ({ size = 18 }) => svg(<><rect width="18" height="12" x="3" y="8" rx="3" /><path d="M12 4v4M8 13v2M16 13v2" /></>, size);

/* -------------------------------- Utilities ------------------------------- */
function initials(name = "") {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function timeOf(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

function dayKey(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toDateString();
}

function dayLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  const opts = { month: "short", day: "numeric" };
  if (d.getFullYear() !== today.getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString([], opts);
}

function shortText(s, max = 120) {
  const clean = String(s || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function formatBytes(n) {
  if (!n || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageFile(f) {
  return /^image\//i.test(f.type || "") || f.type === "image" || /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(f.name || "");
}

// Quote-reply format kept in plain text so agents in the portal see a readable
// "> Name: snippet" quote and we can render a rich quoted block in our bubbles.
function parseBody(raw = "") {
  const str = String(raw || "");
  const lines = str.split("\n");
  if (!lines[0]?.startsWith("> ")) return { quote: null, body: str };
  const qLines = [];
  let i = 0;
  while (i < lines.length && lines[i].startsWith(">")) {
    qLines.push(lines[i].replace(/^>\s?/, ""));
    i++;
  }
  if (i < lines.length && lines[i].trim() === "") i++;
  const first = qLines.shift() ?? "";
  const m = /^([^:\n]{1,80}):\s*([\s\S]*)$/.exec(first);
  if (!m) return { quote: null, body: str };
  const author = m[1].trim();
  const snippet = [m[2], ...qLines].join("\n").trim();
  if (!author || !snippet) return { quote: null, body: str };
  return { quote: { author, snippet }, body: lines.slice(i).join("\n") };
}

function makeReplyText(quote, body) {
  const snippet = shortText(quote.snippet, 160);
  const header = `> ${quote.author}: ${snippet}`;
  return body ? `${header}\n\n${body}` : header;
}

function friendlyError(err) {
  if (!err) return "";
  switch (err.type) {
    case "IDENTITY_REQUIRED": return "This chat channel only accepts signed-in visitors. Turn off identity requirement in the channel settings to allow guest chat.";
    case "ORIGIN_NOT_ALLOWED": return "This website is not on the Allowed domains list for this chat channel. Add this address in the OctoVoz portal.";
    case "CHAT_UNAVAILABLE": return "Chat is temporarily unavailable. Please try again shortly.";
    case "RATE_LIMITED": return "Too many messages right now. Please wait a moment and try again.";
    case "CONFLICT": return "This conversation has ended. Start a new one to continue.";
    case "NETWORK": return "Could not reach chat. Check your connection and try again.";
    default: return err.message || "Something went wrong. Please try again.";
  }
}

function focusComposer() {
  setTimeout(() => document.querySelector(".composer-input")?.focus(), 40);
}

/* ---------------------------------- Avatar -------------------------------- */
function Avatar({ name, bot = false, size = 32 }) {
  if (bot) {
    return <span className="avatar avatar--bot" style={{ width: size, height: size }}><BotIcon size={18} /></span>;
  }
  return <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">{initials(name)}</span>;
}

/* ------------------------------- Attachments ------------------------------ */
function FileAttachment({ file }) {
  if (isImageFile(file)) {
    return (
      <a className="file-image" href={file.url} target="_blank" rel="noopener noreferrer">
        <img src={file.thumbUrl || file.url} alt={file.name} loading="lazy" />
      </a>
    );
  }
  return (
    <a className="file-card" href={file.url} target="_blank" rel="noopener noreferrer">
      <span className="file-card-icon"><FileIcon size={20} /></span>
      <span className="file-card-info">
        <span className="file-card-name">{file.name}</span>
        {file.size ? <span className="file-card-size">{formatBytes(file.size)}</span> : null}
      </span>
    </a>
  );
}

/* ------------------------------- Chat Bubble ------------------------------ */
const BUBBLE_SIZE = 60;
const BUBBLE_MARGIN = 22;
const POS_KEY = "octovoz-chat-bubble-pos";

function defaultBubblePos(size = BUBBLE_SIZE) {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  return { x: window.innerWidth - size - BUBBLE_MARGIN, y: window.innerHeight - size - BUBBLE_MARGIN };
}

function clampBubblePos(pos, size = BUBBLE_SIZE) {
  if (typeof window === "undefined") return pos;
  const pad = 8;
  return {
    x: Math.min(Math.max(pad, pos.x), Math.max(pad, window.innerWidth - size - pad)),
    y: Math.min(Math.max(pad, pos.y), Math.max(pad, window.innerHeight - size - pad)),
  };
}

function readBubblePos(size) {
  try {
    const raw = JSON.parse(localStorage.getItem(POS_KEY) || "null");
    if (raw && Number.isFinite(raw.x) && Number.isFinite(raw.y)) return clampBubblePos(raw, size);
  } catch { /* ignore */ }
  return defaultBubblePos(size);
}

function panelLayout(pos, launcherSize) {
  if (typeof window === "undefined") {
    return { panel: {}, teaser: {}, placeAbove: true };
  }
  const pad = 8;
  const gap = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = vw <= 480;
  const panelW = mobile ? vw - 16 : Math.min(400, vw - 32);
  const panelH = Math.min(mobile ? Math.round(vh * 0.72) : 630, vh - (mobile ? 96 : 122));

  let left;
  if (mobile) {
    left = pad;
  } else {
    const launcherCenter = pos.x + launcherSize / 2;
    left = launcherCenter > vw / 2 ? pos.x + launcherSize - panelW : pos.x;
    left = Math.min(Math.max(pad, left), vw - panelW - pad);
  }

  const spaceAbove = pos.y - pad;
  const spaceBelow = vh - (pos.y + launcherSize) - pad;
  const placeAbove = spaceAbove >= panelH + gap || spaceAbove >= spaceBelow;
  let top = placeAbove ? pos.y - gap - panelH : pos.y + launcherSize + gap;
  top = Math.min(Math.max(pad, top), vh - panelH - pad);

  const panel = {
    left,
    top,
    right: "auto",
    bottom: "auto",
    width: mobile ? "auto" : panelW,
    height: panelH,
  };
  if (mobile) { panel.left = 8; panel.right = 8; }

  const teaserW = Math.min(280, vw - 32);
  let teaserLeft = pos.x + launcherSize / 2 - teaserW / 2;
  teaserLeft = Math.min(Math.max(pad, teaserLeft), vw - teaserW - pad);
  const teaserTop = placeAbove ? pos.y - gap - 10 - 86 : pos.y + launcherSize + gap;
  const teaser = {
    left: teaserLeft,
    top: Math.min(Math.max(pad, teaserTop), vh - 120),
    right: "auto",
    bottom: "auto",
    width: teaserW,
  };

  return { panel, teaser, placeAbove };
}

export default function CustomChat({ userName }) {
  const { open, setOpen, unread } = useChatStatus();
  const { accent } = useChat();
  const [teaserClosed, setTeaserClosed] = useState(false);
  const launcherRef = useRef(null);
  const dragRef = useRef(null);
  const suppressClickRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [launcherSize, setLauncherSize] = useState(() => (typeof window !== "undefined" && window.innerWidth <= 480 ? 56 : 60));
  const [pos, setPos] = useState(() => readBubblePos(typeof window !== "undefined" && window.innerWidth <= 480 ? 56 : 60));

  useEffect(() => {
    const sync = () => {
      const size = window.innerWidth <= 480 ? 56 : 60;
      setLauncherSize(size);
      setPos((p) => clampBubblePos(p, size));
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch { /* ignore */ }
  }, [pos]);

  const closePanel = useCallback(() => {
    setOpen(false);
    setTimeout(() => launcherRef.current?.focus(), 0);
  }, [setOpen]);

  const onLauncherPointerDown = (e) => {
    if (e.button !== 0) return;
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic events in tests */ }
  };

  const onLauncherPointerMove = (e) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    if (!d.moved) {
      d.moved = true;
      setDragging(true);
    }
    setPos(clampBubblePos({ x: d.originX + dx, y: d.originY + dy }, launcherSize));
  };

  const finishDrag = (e) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) suppressClickRef.current = true;
    dragRef.current = null;
    setDragging(false);
  };

  const onLauncherClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setOpen(!open);
  };

  const layout = panelLayout(pos, launcherSize);

  const ui = (
    <div className="chat" style={{ "--accent": accent || "#5b4bff" }}>
      {/* stays mounted when closed, so the draft and conversation are kept */}
      <ChatPanel userName={userName} open={open} onClose={closePanel} layoutStyle={layout.panel} />

      {!open && !teaserClosed && (
        <div className={cx("teaser", !layout.placeAbove && "teaser--below")} style={layout.teaser}>
          <button type="button" className="teaser-close" onClick={() => setTeaserClosed(true)} aria-label="Dismiss greeting">
            <CloseIcon size={14} />
          </button>
          <button type="button" className="teaser-open" onClick={() => { setTeaserClosed(true); setOpen(true); }}>
            <span className="teaser-avatar"><HeadsetIcon size={20} /></span>
            <span className="teaser-text">
              <strong>{userName ? `Hi ${userName}!` : "Hi there!"} 👋</strong>
              <span>Need a hand? Chat with our team.</span>
            </span>
          </button>
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        draggable={false}
        className={cx("launcher", open && "launcher--open", dragging && "launcher--dragging")}
        style={{ left: pos.x, top: pos.y, right: "auto", bottom: "auto" }}
        onPointerDown={onLauncherPointerDown}
        onPointerMove={onLauncherPointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={onLauncherClick}
        aria-expanded={open}
        aria-label={open ? "Close chat" : "Open chat (drag to move)"}
        title={open ? "Close chat" : "Chat with us (drag to move)"}
      >
        <span className="launcher-icon launcher-icon--chat"><ChatBubbleIcon size={28} /></span>
        <span className="launcher-icon launcher-icon--close"><CloseIcon size={26} /></span>
        {!open && unread > 0 && (
          <span className="badge" aria-label={`${unread} unread messages`}>{unread > 99 ? "99+" : unread}</span>
        )}
      </button>
    </div>
  );

  // Portal to <body> so page wrappers with transforms or backdrop-filters never trap fixed positioning
  return typeof document === "undefined" ? ui : createPortal(ui, document.body);
}

/* -------------------------------- Chat Panel ------------------------------ */
const QUICK_STARTS = [
  { icon: "💬", label: "I have a general question", text: "Hi! I have a general question." },
  { icon: "🧾", label: "Billing & invoices", text: "Hi! I have a question about billing." },
  { icon: "🛠️", label: "Technical support", text: "Hi! I need some technical support." },
  { icon: "✨", label: "Pricing & plans", text: "Hi! Can you tell me about pricing and plans?" },
];

function ChatPanel({ userName, open, onClose, layoutStyle }) {
  const { client, config, configError } = useChat();
  const { online, connection } = useChatStatus();
  const list = useConversations();

  const [currentId, setCurrentId] = useState(null);
  const [fresh, setFresh] = useState(false); // user chose "new conversation"
  const [showList, setShowList] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [agentTyping, setAgentTyping] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [copiedKey, setCopiedKey] = useState(null);
  const [highlightKey, setHighlightKey] = useState(null);

  const conv = useConversation(currentId);
  const listRef = useRef(null);
  const rowRefs = useRef(new Map());
  const stickRef = useRef(true);
  const prevHeightRef = useRef(null);
  const copyTimer = useRef(null);
  const flashTimer = useRef(null);

  // open the latest conversation by default
  useEffect(() => {
    if (!currentId && !fresh && list.items[0]) setCurrentId(list.items[0].id);
  }, [currentId, fresh, list.items]);

  useEffect(() => setReplyTo(null), [currentId]);

  // close on Escape (leaves the conversation list first if it is open)
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (showList) setShowList(false);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, showList, onClose]);

  // focus the input when opened, without jumping scroll
  useEffect(() => {
    if (!open) return;
    stickRef.current = true;
    const t = setTimeout(() => {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
      document.querySelector(".composer-input:not([disabled])")?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(t);
  }, [open]);

  // agent typing indicator over the live stream (harmless if none arrive)
  useEffect(() => {
    setAgentTyping(false);
    if (!currentId) return undefined;
    let timer = null;
    const off = client.on("typing", (data) => {
      if (!data || data.conversationId !== currentId || data.from === "visitor") return;
      clearTimeout(timer);
      if (data.on === false) setAgentTyping(false);
      else {
        setAgentTyping(true);
        timer = setTimeout(() => setAgentTyping(false), 5000);
      }
    });
    return () => { off(); clearTimeout(timer); };
  }, [client, currentId]);

  // scroll to bottom for new messages when already near the bottom
  const count = conv.messages.length + conv.pending.length;
  useEffect(() => {
    if (!open || showList) return;
    const el = listRef.current;
    if (el && prevHeightRef.current != null) {
      // keep position after loading older messages
      el.scrollTop += el.scrollHeight - prevHeightRef.current;
      prevHeightRef.current = null;
    } else if (el && stickRef.current) {
      el.scrollTop = el.scrollHeight;
    }
    setLoadingOlder(false);
  }, [open, showList, count, currentId, agentTyping, conv.loading]);

  // mark read while the visitor is looking at an open panel
  useEffect(() => {
    if (!open || showList || !currentId || conv.loading) return undefined;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") conv.markRead();
    }, 350);
    return () => clearTimeout(t);
  }, [open, showList, currentId, count, conv.loading, conv]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    clearTimeout(copyTimer.current);
    clearTimeout(flashTimer.current);
  }, []);

  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const loadOlder = async () => {
    if (loadingOlder || !conv.loadOlder) return;
    const el = listRef.current;
    prevHeightRef.current = el ? el.scrollHeight : null;
    setLoadingOlder(true);
    try {
      await conv.loadOlder();
    } finally {
      setLoadingOlder(false);
    }
  };

  const items = useMemo(() => {
    const out = [];
    for (const m of conv.messages) {
      const parsed = parseBody(m.text);
      out.push({
        key: `m-${m.id}`,
        id: m.id,
        mine: m.from === "visitor",
        from: m.from,
        sender: m.from === "visitor" ? userName || "You" : m.agent?.name || (m.from === "bot" ? "Bot" : "Support"),
        at: m.at,
        quote: parsed.quote,
        text: parsed.body,
        files: m.files || [],
      });
    }
    for (const p of conv.pending) {
      const parsed = parseBody(p.text || "");
      out.push({
        key: `p-${p.echoId}`,
        echoId: p.echoId,
        mine: true,
        from: "visitor",
        sender: userName || "You",
        at: p.at,
        quote: parsed.quote,
        text: parsed.body || (p.fileName ? `📎 ${p.fileName}` : ""),
        files: [],
        pending: !p.failed,
        failed: Boolean(p.failed),
        rawText: p.text || "",
      });
    }

    const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().replace(/…$/, "");
    for (let i = 0; i < out.length; i++) {
      const it = out[i];
      if (it.quote) {
        const prefix = norm(it.quote.snippet).slice(0, 60);
        const find = (checkAuthor) => {
          for (let j = i - 1; j >= 0; j--) {
            const cand = out[j];
            const have = norm(cand.text);
            if (!have || !prefix || !have.startsWith(prefix)) continue;
            if (checkAuthor && it.quote.author && cand.sender !== it.quote.author) continue;
            return cand.key;
          }
          return null;
        };
        it.targetKey = find(true) || find(false);
      }
      const prev = out[i - 1];
      const next = out[i + 1];
      const sameGroup = (other) => Boolean(
        other &&
        other.mine === it.mine &&
        other.sender === it.sender &&
        !other.failed &&
        !it.failed &&
        dayKey(other.at) === dayKey(it.at) &&
        Math.abs(new Date(it.at) - new Date(other.at)) < 10 * 60 * 1000
      );
      it.first = !sameGroup(prev);
      it.last = !sameGroup(next);
      it.showDay = !prev || dayKey(prev.at) !== dayKey(it.at);
    }
    return out;
  }, [conv.messages, conv.pending, userName]);

  // returns true when handled (sent, or failed bubble shown in the thread), so composer keeps draft on false
  const send = async ({ text, file, quote = null, alreadyQuoted = false }) => {
    setError(null);
    setBusy(true);
    stickRef.current = true;
    const body = quote ? makeReplyText(quote, text || "") : (text || "");
    const finalText = alreadyQuoted ? text : body;
    let inConversation = Boolean(currentId);
    try {
      if (currentId) {
        await conv.send({ text: finalText || undefined, file });
        setReplyTo(null);
        list.refresh();
      } else {
        // the first message creates the visitor and the conversation
        const c = await client.startConversation(finalText || file?.name || "Hello!");
        inConversation = true;
        setFresh(false);
        setCurrentId(c.id);
        if (file) await client.conversation(c.id).send({ file });
        list.refresh();
      }
      return true;
    } catch (e) {
      if (e.status === 409 && e.data?.conversationId && !inConversation) {
        setCurrentId(e.data.conversationId);
        setFresh(false);
        setError(e);
        return false;
      }
      // a failed message inside a conversation is shown as a bubble with Retry
      if (!inConversation || e.status === 409) setError(e);
      return inConversation;
    } finally {
      setBusy(false);
    }
  };

  const startReply = useCallback((item) => {
    const preview = item.text || (item.files?.[0] ? `📎 ${item.files[0].name}` : "");
    setReplyTo({ key: item.key, sender: item.sender, snippet: preview });
    focusComposer();
  }, []);

  const copyItem = async (item) => {
    try {
      await navigator.clipboard.writeText(item.text || item.quote?.snippet || "");
      setCopiedKey(item.key);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedKey(null), 1500);
    } catch { /* clipboard unavailable */ }
  };

  const jumpTo = (key) => {
    const row = rowRefs.current.get(key);
    const container = listRef.current;
    if (!row || !container) return;
    stickRef.current = false;
    container.scrollTo({ top: Math.max(0, row.offsetTop - 96), behavior: "smooth" });
    setHighlightKey(key);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setHighlightKey(null), 1400);
  };

  const startNew = () => {
    setCurrentId(null);
    setFresh(true);
    setShowList(false);
    setReplyTo(null);
    setError(null);
    focusComposer();
  };

  const retryPending = (item) => {
    conv.dismiss(item.echoId);
    if (item.rawText) send({ text: item.rawText, alreadyQuoted: true });
  };

  const ended = Boolean(currentId) && !conv.loading && !conv.canReply && conv.messages.length > 0;
  const blocked = Boolean(configError && ["ORIGIN_NOT_ALLOWED", "IDENTITY_REQUIRED", "CHAT_UNAVAILABLE"].includes(configError.type));
  const problem = configError || conv.error || error;

  return (
    <section className={cx("panel", open && "panel--open")} hidden={!open} role="dialog" aria-label="Chat with us" style={layoutStyle}>
      <header className="panel-header">
        {showList && !blocked ? (
          <div className="header-left">
            <button type="button" className="header-btn" onClick={() => setShowList(false)} aria-label="Back to chat" title="Back">
              <ArrowLeftIcon />
            </button>
            <div className="header-titles">
              <strong>Conversations</strong>
              <small>{list.items.length} chat{list.items.length === 1 ? "" : "s"}</small>
            </div>
          </div>
        ) : (
          <div className="header-left">
            <span className="header-avatar"><HeadsetIcon size={22} /><i className={cx("presence-dot", online && "presence-dot--on")} /></span>
            <div className="header-titles">
              <strong>{config?.title || "Chat with us"}</strong>
              <small>
                <i className={cx("dot-inline", online ? "dot-inline--on" : "dot-inline--away")} />
                {blocked ? "Chat unavailable" : online == null ? (config?.tagline || "We usually reply in a few minutes") : online ? "Online · here to help" : "Away · leave us a message"}
              </small>
            </div>
          </div>
        )}

        <div className="header-actions">
          {!showList && !blocked && (
            <>
              <button type="button" className="header-btn" onClick={() => setShowList(true)} aria-label="Conversation history" title="Conversations">
                <HistoryIcon />
              </button>
              <button type="button" className="header-btn" onClick={startNew} aria-label="New conversation" title="New conversation">
                <EditIcon />
              </button>
            </>
          )}
          <button type="button" className="header-btn" onClick={onClose} aria-label="Close chat" title="Close">
            <CloseIcon />
          </button>
        </div>
      </header>

      {showList && !blocked ? (
        <ConversationList
          items={list.items}
          loading={list.loading}
          currentId={currentId}
          onSelect={(id) => { setCurrentId(id); setFresh(false); setShowList(false); setError(null); }}
          onNew={startNew}
        />
      ) : (
        <>
          <div className="messages" ref={listRef} onScroll={onScroll} role="log" aria-live="polite" aria-label="Messages">
            {blocked ? (
              <div className="blocked-card" role="alert">
                <span className="blocked-icon" aria-hidden="true">🌐</span>
                <h3>Chat isn't reachable from this site</h3>
                <p>{friendlyError(configError)}</p>
                {configError.type === "ORIGIN_NOT_ALLOWED" && (
                  <p className="blocked-tip">
                    In the OctoVoz portal go to <strong>Channels → your website channel → Allowed domains</strong> and add
                    this site's domain. You can also run <code>npm run dev:https</code> and allow <code>localhost</code>.
                  </p>
                )}
                <button type="button" className="primary-btn" onClick={() => window.location.reload()}>Try again</button>
              </div>
            ) : (
              <>
            {conv.hasOlder && currentId && (
              <div className="older-wrap">
                <button type="button" className="older-btn" onClick={loadOlder} disabled={loadingOlder}>
                  {loadingOlder ? "Loading…" : "Load earlier messages"}
                </button>
              </div>
            )}

            {!currentId ? (
              <Welcome
                userName={userName}
                disabled={busy}
                connecting={busy || connection === "connecting"}
                onPick={(text) => send({ text })}
              />
            ) : conv.loading && conv.messages.length === 0 ? (
              <div className="loading-state" role="status">
                <span className="spinner" />
                <span>Loading messages…</span>
              </div>
            ) : (
              <>
                {items.map((item) => (
                  <Fragment key={item.key}>
                    {item.showDay && <div className="day-divider"><span>{dayLabel(item.at)}</span></div>}
                    <BubbleRow
                      item={item}
                      highlight={highlightKey === item.key}
                      copied={copiedKey === item.key}
                      registerRef={(el) => {
                        if (el) rowRefs.current.set(item.key, el);
                        else rowRefs.current.delete(item.key);
                      }}
                      onReply={() => startReply(item)}
                      onCopy={() => copyItem(item)}
                      onJump={() => item.targetKey && jumpTo(item.targetKey)}
                      onRetry={() => retryPending(item)}
                      onDismiss={() => conv.dismiss(item.echoId)}
                    />
                  </Fragment>
                ))}
                {agentTyping && (
                  <div className="msg msg--theirs msg--first msg--last">
                    <div className="msg-avatar-wrap"><Avatar name="Support" /></div>
                    <div className="msg-main">
                      <div className="bubble typing-bubble" aria-label="Typing">
                        <span /><span /><span />
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
              </>
            )}
            <div className="messages-tail" />
          </div>

          {!blocked && problem && (
            <div className="error-banner" role="alert">
              <span>{friendlyError(problem)}</span>
              {!configError && <button type="button" onClick={() => setError(null)} aria-label="Dismiss error"><CloseIcon size={14} /></button>}
            </div>
          )}

          {blocked ? null : ended ? (
            <div className="ended-bar">
              <p>This conversation has ended.</p>
              <button type="button" className="primary-btn" onClick={startNew}>Start a new conversation</button>
            </div>
          ) : (
            <Composer
              busy={busy}
              maxBytes={config?.files?.maxBytes}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              onSend={(msg) => send(msg)}
              onTyping={currentId ? conv.typing : undefined}
            />
          )}
        </>
      )}

      <footer className="powered-by">
        <span>{connection === "open" ? "Live chat" : connection === "connecting" ? "Connecting…" : "Messaging"}</span>
        <span className="powered-sep">·</span>
        <span>Powered by OctoVoz</span>
      </footer>
    </section>
  );
}

/* ------------------------------ Welcome State ----------------------------- */
function Welcome({ userName, disabled, connecting, onPick }) {
  return (
    <div className="welcome">
      <div className="welcome-hero">
        <span className="welcome-logo"><HeadsetIcon size={28} /></span>
        <h2>{userName ? `Hi ${userName}!` : "Hi there!"} 👋</h2>
        <p>Welcome! How can we help you today? Send us a message below, or pick a topic to get started.</p>
      </div>
      <div className="quick-list" role="group" aria-label="Quick start topics">
        {QUICK_STARTS.map((q) => (
          <button key={q.label} type="button" className="quick-chip" disabled={disabled} onClick={() => onPick(q.text)}>
            <span className="quick-emoji" aria-hidden="true">{q.icon}</span>
            <span>{q.label}</span>
            <ChevronRightIcon size={15} />
          </button>
        ))}
      </div>
      {connecting && <p className="connecting-note" role="status">Starting your conversation…</p>}
    </div>
  );
}

/* ---------------------------- Conversation List --------------------------- */
function ConversationList({ items, loading, currentId, onSelect, onNew }) {
  return (
    <div className="conv-list-wrap">
      <div className="conv-list-top">
        <button type="button" className="primary-btn primary-btn--block" onClick={onNew}>
          <EditIcon size={16} /> New conversation
        </button>
      </div>
      <div className="conv-list">
        {loading && items.length === 0 && <p className="muted-center">Loading conversations…</p>}
        {!loading && items.length === 0 && <p className="muted-center">No conversations yet. Start a new one above!</p>}
        {items.map((c) => {
          const preview = c.lastMessage?.text || (c.lastMessage?.files ? "📎 Attachment" : "Conversation");
          const active = c.id === currentId;
          return (
            <button key={c.id} type="button" className={cx("conv-item", active && "conv-item--active")} onClick={() => onSelect(c.id)}>
              <span className="conv-item-icon"><ChatBubbleIcon size={20} /></span>
              <span className="conv-item-body">
                <span className="conv-item-top">
                  <strong>{dayLabel(c.lastActivityAt || c.createdAt)} {timeOf(c.lastActivityAt || c.createdAt)}</strong>
                  {c.canReply ? <span className="status-pill status-pill--open">Open</span> : <span className="status-pill">Ended</span>}
                </span>
                <span className="conv-item-preview">{shortText(preview, 64)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* --------------------------------- Bubble --------------------------------- */
function BubbleRow({ item, highlight, copied, registerRef, onReply, onCopy, onJump, onRetry, onDismiss }) {
  const canReply = !item.pending && !item.failed;
  return (
    <div
      ref={registerRef}
      className={cx(
        "msg",
        item.mine ? "msg--mine" : "msg--theirs",
        item.first && "msg--first",
        item.last && "msg--last",
        item.pending && "msg--pending",
        item.failed && "msg--failed",
        highlight && "msg--highlight",
      )}
    >
      {!item.mine && (
        <div className="msg-avatar-wrap">
          {item.last ? <Avatar name={item.sender} bot={item.from === "bot"} /> : null}
        </div>
      )}

      <div className="msg-main">
        {item.first && <div className="msg-sender">{item.sender}</div>}
        <div className="bubble-line">
          <div className="bubble" onDoubleClick={() => canReply && onReply()}>
            {item.quote && (
              <button
                type="button"
                className="quote-block"
                onClick={(e) => { e.stopPropagation(); if (item.targetKey) onJump(); }}
                disabled={!item.targetKey}
                title={item.targetKey ? "Jump to original message" : undefined}
              >
                <span className="quote-author">{item.quote.author}</span>
                <span className="quote-snippet">{item.quote.snippet}</span>
              </button>
            )}

            {item.text ? <span className="bubble-text">{item.text}</span> : null}
            {item.files.map((f) => <FileAttachment key={f.id} file={f} />)}

            <span className="bubble-meta">
              {item.pending ? "Sending…" : timeOf(item.at)}
              {item.mine && !item.failed && !item.pending && <DoubleCheckIcon size={14} />}
            </span>
          </div>

          {(canReply || item.text) && (
            <div className="msg-actions">
              {canReply && (
                <button type="button" className="msg-action" onClick={onReply} aria-label={`Reply to ${item.sender}`} title="Reply">
                  <ReplyIcon size={15} />
                </button>
              )}
              {item.text && (
                <button type="button" className="msg-action" onClick={onCopy} aria-label="Copy message" title={copied ? "Copied!" : "Copy"}>
                  {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                </button>
              )}
            </div>
          )}
        </div>

        {item.failed && (
          <div className="msg-failed" role="alert">
            <span>Not sent</span>
            {item.rawText && <button type="button" onClick={onRetry}>Retry</button>}
            <button type="button" onClick={onDismiss}>Remove</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------- Composer -------------------------------- */
function Composer({ busy, maxBytes, replyTo, onCancelReply, onSend, onTyping }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const textarea = useRef(null);
  const idle = useRef(null);
  const lastTyping = useRef(0);

  const stopTyping = () => {
    clearTimeout(idle.current);
    if (lastTyping.current) onTyping?.(false);
    lastTyping.current = 0;
  };
  useEffect(() => () => clearTimeout(idle.current), []);

  // auto-grow textarea up to 120px
  useEffect(() => {
    const el = textarea.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) { setPreviewUrl(""); return undefined; }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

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

  const acceptFile = (f) => {
    if (!f) return;
    if (maxBytes && f.size > maxBytes) {
      setFileError(`File is too large (max ${formatBytes(maxBytes)}).`);
      return;
    }
    setFileError("");
    setFile(f);
  };

  const pick = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    acceptFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    const t = text.trim();
    if (busy || (!t && !file)) return;
    stopTyping();
    setText("");
    setFile(null);
    setFileError("");
    const quote = replyTo ? { author: replyTo.sender, snippet: replyTo.snippet } : null;
    const sent = await onSend({ text: t || undefined, file: file ?? undefined, quote });
    if (!sent) { setText(t); setFile(file); }
  };

  return (
    <form
      className={cx("composer", dragging && "composer--drag")}
      onSubmit={submit}
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); acceptFile(e.dataTransfer?.files?.[0]); }}
    >
      {fileError && <p className="composer-error" role="alert">{fileError}</p>}

      {replyTo && (
        <div className="reply-preview">
          <div className="reply-preview-bar" />
          <div className="reply-preview-body">
            <span className="reply-preview-title">Replying to {replyTo.sender}</span>
            <span className="reply-preview-text">{shortText(replyTo.snippet, 110)}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onCancelReply} aria-label="Cancel reply" title="Cancel reply">
            <CloseIcon size={16} />
          </button>
        </div>
      )}

      {file && (
        <div className="attached-preview">
          {previewUrl ? <img src={previewUrl} alt={file.name} /> : <span className="attached-icon"><FileIcon size={20} /></span>}
          <span className="attached-info">
            <span className="attached-name">{file.name}</span>
            <span className="attached-size">{formatBytes(file.size)}</span>
          </span>
          <button type="button" className="icon-btn" onClick={() => setFile(null)} aria-label="Remove file" title="Remove file">
            <CloseIcon size={16} />
          </button>
        </div>
      )}

      <div className="composer-row">
        <input ref={input} type="file" hidden onChange={pick} tabIndex={-1} />
        <button type="button" className="composer-icon-btn" onClick={() => input.current.click()} aria-label="Attach a file" title="Attach a file">
          <ClipIcon size={20} />
        </button>
        <textarea
          ref={textarea}
          className="composer-input"
          rows={1}
          value={text}
          maxLength={4000}
          placeholder={replyTo ? "Write a reply…" : "Type a message…"}
          aria-label="Message"
          onChange={change}
          onPaste={(e) => {
            const f = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"))?.getAsFile();
            if (f) { e.preventDefault(); acceptFile(f); }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit(e);
            }
          }}
        />
        <button
          type="submit"
          className="send-btn"
          disabled={busy || (!text.trim() && !file)}
          aria-label="Send message"
          title="Send message"
        >
          <SendIcon size={19} />
        </button>
      </div>
    </form>
  );
}
