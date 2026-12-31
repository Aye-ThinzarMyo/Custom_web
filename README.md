# Custom chat UI test for @octovoz/chat-react 0.1.0

Needs Node 20.19+ (or 22.12+).

## Run

    npm install
    cp .env.example .env     # set chat host and site key (same as your default UI test)
    npm run dev

Log in as `yuu ko` or `min min`, password `demo123`.

## Allowed domains
The package README says the chat only works from https websites listed under
**Allowed domains** in the portal. Add the address you test from. Options:

- the same setup you used for the default UI test
- `npm run dev:https` (self-signed certificate, https://localhost:5173)
- a tunnel: `cloudflared tunnel --url http://localhost:5173`, then allow that domain

`ORIGIN_NOT_ALLOWED` in the chat panel means the address is not on the list.

## Sender name
- With `CHAT_IDENTITY_KEY`: the dev server signs `{ id, name }` for the logged-in
  account (`server/demoAuth.js`). Use this for real customers.
- Without it: the name is passed as the anonymous visitor's `name`. It is not verified.
- In the bubbles, your own messages show the account name; agent messages show
  the agent's name.
- Each account has its own localStorage keys, so accounts do not share chats.

## Custom chat bubble features
- Floating bubble launcher with brand accent color, animated open/close icon,
  unread count badge, and a dismissible greeting teaser.
- Modern message bubbles grouped by sender, with avatars/initials, agent/visitor
  names, timestamps, day dividers, and delivered/sending/failed states.
- Send messages with `Enter` (`Shift+Enter` for a new line), or tap a quick-start
  topic on the welcome screen.
- **Reply to a specific bubble (quote-reply):** hover a bubble (or double-click it)
  and tap the reply icon, or tap Reply on touch screens. A preview appears above
  the composer. Quotes are sent as readable text (`> Name: snippet` followed by
  your reply) so agents see them in the portal too. Tap the quote block inside a
  bubble to jump to and highlight the original message.
- Attach files (paperclip, paste an image, or drag & drop), with image thumbnails
  and file cards in bubbles.
- Conversation history button in the header to switch between chats or start a
  new one; ended conversations offer "Start a new conversation".

## Test checklist
1. Log in as yuu ko, open the bubble, send a message: the bubble says "yuu ko".
2. In the portal, check the conversation shows yuu ko.
3. Reply as an agent: it appears live with the agent's name.
4. Hover that agent bubble, click **Reply**, type a reply, and send: your bubble
   shows the quoted message. Click the quote to jump to the original.
5. Close the panel, reply again from the portal: the launcher shows an unread badge.
6. Attach a file (paperclip, drag & drop, or paste an image).
7. Log out, log in as min min: yuu ko's messages are not visible.
8. Log in as yuu ko again: the history is back (also check the header's
   Conversations button).
9. Resolve the conversation in the portal, then start a new one.

## Files
- `src/CustomChat.jsx` - the custom chat bubble UI (hooks only, portaled to `<body>`)
- `src/ChatRoot.jsx` - `ChatProvider` setup, per-account storage, identity
- `src/styles.css` - all styling (`unstyled` turns off the package CSS)

The demo login is for local testing only, not production.
