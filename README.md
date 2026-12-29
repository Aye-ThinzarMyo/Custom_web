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

## Test checklist
1. Log in as yuu ko, send a message: the bubble says "yuu ko".
2. In the portal, check the conversation shows yuu ko.
3. Reply as an agent: it appears live with the agent's name.
4. Close the panel, reply again: the launcher shows an unread badge.
5. Attach a file.
6. Log out, log in as min min: yuu ko's messages are not visible.
7. Log in as yuu ko again: the history is back.
8. Resolve the conversation in the portal, then start a new one.

## Files
- `src/CustomChat.jsx` - the custom UI (hooks only)
- `src/ChatRoot.jsx` - `ChatProvider` setup, per-account storage, identity
- `src/styles.css` - all styling (`unstyled` turns off the package CSS)

The demo login is for local testing only, not production.
