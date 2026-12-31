# Custom chat bubble UI for @octovoz/chat-react 0.1.0

Bubble-only chat widget — no login form. Needs Node 20.19+ (or 22.12+).

## Run

    npm install
    cp .env.example .env     # set chat host and site key (or edit defaults in src/App.jsx)
    npm run dev

The floating chat bubble appears at the bottom-right of the page right away.
There is no login form: visitors chat anonymously as guests (this channel has
`requireIdentity: false`). Each browser keeps its own visitor token in
`localStorage`, so reloading the page resumes that visitor's conversations.

## Allowed domains
The chat only works from https websites listed under **Allowed domains** in the
portal. Add the address you test from. Options:

- the same setup you used for the default UI test
- `npm run dev:https` (self-signed certificate, https://localhost:5173)
- a tunnel: `cloudflared tunnel --url http://localhost:5173`, then allow that domain

`ORIGIN_NOT_ALLOWED` in the chat panel means the address is not on the list.

## Visitor identity
- Without login, visitors connect anonymously. Their own bubbles show **"You"**;
  agent bubbles show the agent's name. Agents see the default anonymous visitor
  label in the portal.
- Each browser/device has its own anonymous visitor token in `localStorage`.
- If you later embed this on a site that already has its own signed-in users, pass
  `user={{ id, name, signed }}` and `identity` to `ChatRoot` (`src/ChatRoot.jsx`).

## Custom chat bubble features
- Floating bubble launcher with brand accent color, animated open/close icon,
  unread count badge, and a dismissible greeting teaser.
- Modern message bubbles grouped by sender, with avatars/initials, agent names,
  timestamps, day dividers, and sending/failed states.
- Send messages with `Enter` (`Shift+Enter` for a new line), or tap a quick-start
  topic on the welcome screen.
- **Reply to a specific bubble (quote-reply):** hover a bubble (or double-click it)
  and tap the reply icon (reply buttons are always visible on touch screens). A
  preview appears above the composer. Quotes are sent as readable text
  (`> Name: snippet` followed by your reply) so agents see them in the portal too.
  Tap the quote block inside a bubble to jump to and highlight the original.
- Attach files (paperclip, paste an image, or drag & drop), with image thumbnails
  and file cards in bubbles.
- Conversation history button in the header to switch between chats or start a
  new one; ended conversations offer "Start a new conversation".

## Test checklist
1. Open the page: only the chat bubble appears (no login form). Click it to open.
2. Send a message (type or tap a quick-start topic): the bubble shows **"You"**,
   and the conversation is created on the host.
3. Reply as an agent in the portal: it appears live with the agent's name.
4. Hover that agent bubble, click **Reply**, type a reply, and send: your bubble
   shows the quoted message. Click the quote to jump to the original.
5. Close the panel, reply again from the portal: the launcher shows an unread badge.
6. Attach a file (paperclip, drag & drop, or paste an image).
7. Reload the page: your conversation history resumes without logging in.
8. Resolve the conversation in the portal, then start a new one.

## Files
- `src/App.jsx` - renders only `<ChatRoot>` (host and site key defaults live here)
- `src/ChatRoot.jsx` - `ChatProvider` setup (anonymous by default; optional signed `user` support)
- `src/CustomChat.jsx` - the custom chat bubble UI (hooks only, portaled to `<body>`)
- `src/styles.css` - all styling (`unstyled` turns off the package CSS)
