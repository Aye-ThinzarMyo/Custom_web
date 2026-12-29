// Demo login for the Vite dev server. NOT for production: use your real auth.
import crypto from "node:crypto";
import { identityProof } from "@octovoz/chat-server";

// id must be stable and use only A-Z a-z 0-9 . _ : @ + -  (so no spaces)
const ACCOUNTS = [
  { id: "yuu-ko", name: "yuu ko", password: "demo123" },
  { id: "min-min", name: "min min", password: "demo123" },
];

export function demoAuth(identityKey) {
  const sessions = new Map(); // cookie value -> account

  const json = (res, status, body) => {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(body));
  };
  const sid = (req) => /(?:^|;\s*)demo_sid=([^;]+)/.exec(req.headers.cookie ?? "")?.[1];
  const publicUser = ({ id, name }) => ({ id, name, signed: Boolean(identityKey) });

  async function handle(req, res, next) {
    const path = req.url.split("?")[0];
    if (!path.startsWith("/api/")) return next();
    const user = sessions.get(sid(req));

    if (path === "/api/login" && req.method === "POST") {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      let body = {};
      try { body = JSON.parse(raw); } catch { /* handled below */ }
      const account = ACCOUNTS.find(
        (a) => a.name === String(body.username ?? "").trim().toLowerCase() && a.password === body.password,
      );
      if (!account) return json(res, 401, { message: "Wrong username or password" });
      const value = crypto.randomUUID();
      sessions.set(value, account);
      res.setHeader("Set-Cookie", `demo_sid=${value}; HttpOnly; SameSite=Lax; Path=/`);
      return json(res, 200, publicUser(account));
    }
    if (path === "/api/logout" && req.method === "POST") {
      sessions.delete(sid(req));
      res.setHeader("Set-Cookie", "demo_sid=; Max-Age=0; Path=/");
      return json(res, 200, {});
    }
    if (path === "/api/me") return user ? json(res, 200, publicUser(user)) : json(res, 401, {});
    if (path === "/api/chat-identity") {
      if (!user || !identityKey) return json(res, 401, {});
      try {
        return json(res, 200, { identity: identityProof(identityKey, { id: user.id, name: user.name }) });
      } catch (err) {
        return json(res, 500, { message: err.message });
      }
    }
    return next();
  }

  return {
    name: "demo-auth",
    configureServer: (server) => { server.middlewares.use(handle); },
    configurePreviewServer: (server) => { server.middlewares.use(handle); },
  };
}
