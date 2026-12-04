// TouchDevelop Revival backend (minimal) - Cloudflare Worker + D1.
// Implements: accounts + sign-in (/oauth/dialog), publishing/listing/fetching scripts,
// user profiles, settings. Everything else in the old API answers with an empty result.

const J = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" },
  });
const emptyList = () => ({ kind: "list", items: [], etags: [], continuation: "" });
const now = () => Math.floor(Date.now() / 1000);
const rid = (n = 8) => {
  const a = crypto.getRandomValues(new Uint8Array(n));
  return Array.from(a, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
};
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const enc = new TextEncoder();

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
async function mkToken(env, userid, days = 30) {
  const exp = now() + days * 86400;
  const body = userid + "." + exp;
  return body + "." + (await hmac(env.TOKEN_SECRET, body));
}
async function userFromToken(env, token) {
  if (!token) return null;
  token = decodeURIComponent(token);
  const p = token.split(".");
  if (p.length !== 3) return null;
  if (parseInt(p[1]) < now()) return null;
  if ((await hmac(env.TOKEN_SECRET, p[0] + "." + p[1])) !== p[2]) return null;
  return p[0];
}
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}

const userJson = (u) => ({
  kind: "user", id: u.id, name: u.name, about: u.about || "", features: 0,
  receivedpositivereviews: 0, activedays: 1, subscribers: 0, score: 0,
  haspicture: false, isadult: true, time: u.created,
});
const scriptJson = (s, username, base) => ({
  kind: "script", id: s.id, time: s.time, userid: s.userid, username: username || "", userscore: 0,
  userhaspicture: false, name: s.name, description: s.description, icon: s.icon,
  iconbackground: s.iconbackground, iconurl: "", positivereviews: 0, cumulativepositivereviews: 0,
  comments: 0, subscribers: 0, capabilities: [], flows: [], haserrors: false, rootid: s.rootid,
  baseid: s.baseid || undefined, updateid: s.id, updatetime: s.time, ishidden: !!s.ishidden,
  islibrary: !!s.islibrary, useCppCompiler: false, installations: 0, runs: 0,
  platforms: JSON.parse(s.platforms || "[]"), screenshotthumburl: "", screenshoturl: "",
  mergeids: [], editor: s.editor || undefined, meta: JSON.parse(s.meta || "{}"), updateroot: s.rootid,
});

async function scriptsWithNames(env, rows) {
  const ids = [...new Set(rows.map((r) => r.userid))];
  const names = {};
  for (const id of ids) {
    const u = await env.DB.prepare("SELECT name FROM users WHERE id=?").bind(id).first();
    names[id] = u ? u.name : "";
  }
  return rows.map((r) => scriptJson(r, names[r.userid]));
}

const page = (body) =>
  new Response(
    `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>TouchDevelop Revival - sign in</title>
<style>body{font:16px system-ui;max-width:380px;margin:12vh auto;padding:0 16px}input,button{width:100%;box-sizing:border-box;padding:12px;margin:6px 0;font:inherit}button{background:#0a7;color:#fff;border:0}.e{color:#c00}</style>${body}`,
    { headers: { "content-type": "text/html; charset=utf-8" } }
  );

async function oauth(request, env, url) {
  const q = url.searchParams;
  const redirect = q.get("redirect_uri") || "/";
  const state = q.get("state") || "";
  // Only allow redirecting back to our own origin
  let ru;
  try { ru = new URL(redirect, url.origin); } catch { return page("<p class=e>Bad redirect.</p>"); }
  if (ru.origin !== url.origin) return page("<p class=e>Bad redirect.</p>");
  let err = "";
  if (request.method === "POST") {
    const f = await request.formData();
    const name = String(f.get("name") || "").trim();
    const pw = String(f.get("password") || "");
    if (!/^[A-Za-z0-9_.-]{3,24}$/.test(name)) err = "Username: 3-24 letters, digits, _ . -";
    else if (pw.length < 8) err = "Password must be at least 8 characters.";
    else {
      let u = await env.DB.prepare("SELECT * FROM users WHERE name=?").bind(name).first();
      if (u) {
        if ((await hashPw(pw, u.salt)) !== u.pwhash) { u = null; err = "Wrong password (that username is taken)."; }
      } else {
        const salt = rid(16);
        u = { id: rid(6), name, salt, pwhash: await hashPw(pw, salt), about: "", created: now() };
        await env.DB.prepare("INSERT INTO users(id,name,salt,pwhash,about,created) VALUES(?,?,?,?,?,?)")
          .bind(u.id, u.name, u.salt, u.pwhash, u.about, u.created).run();
      }
      if (u) {
        const tok = await mkToken(env, u.id);
        const loc = redirect + "#access_token=" + encodeURIComponent(tok) + "&state=" + encodeURIComponent(state) +
          "&id=" + u.id + "&expires_in=2592000&identity_provider=local";
        return new Response(null, { status: 302, headers: { location: loc } });
      }
    }
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  return page(`<h2>Sign in</h2><p>Enter a username and password. New username = new account.</p>
${err ? `<p class=e>${esc(err)}</p>` : ""}
<form method=post>
<input name=name placeholder=Username autocomplete=username required>
<input name=password type=password placeholder="Password (8+ chars)" autocomplete=current-password required>
<button>Sign in / create account</button></form>`);
}

const handler = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (request.method === "OPTIONS")
      return new Response(null, { headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,DELETE,OPTIONS" } });
    if (path === "/oauth/dialog") return oauth(request, env, url);
    if (!path.startsWith("/api/") && path !== "/api") return env.ASSETS.fetch(request);
    if (!env.TOKEN_SECRET) return J({ error: "TOKEN_SECRET not configured" }, 500);

    const seg = path.replace(/^\/api\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    const method = request.method;
    const uid = await userFromToken(env, url.searchParams.get("access_token"));
    const me = uid ? await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(uid).first() : null;
    let body = {};
    if (method === "POST") { try { body = await request.json(); } catch { body = {}; } }
    const count = Math.min(parseInt(url.searchParams.get("count")) || 50, 100);
    const offset = parseInt(url.searchParams.get("continuation")) || 0;
    const listOf = async (rows) => {
      const items = await scriptsWithNames(env, rows.slice(0, count));
      return { kind: "list", items, etags: [], continuation: rows.length > count ? String(offset + count) : "" };
    };

    // ---- batch: POST /api with {array:[{relative_url}]} -> {array:[{code, body, ETag}]} ----
    if (method === "POST" && seg.length === 0 && Array.isArray(body.array)) {
      const out = [];
      for (const item of body.array.slice(0, 100)) {
        let rel = String(item.relative_url || "").replace(/^\/+/, "").replace(/^api\//, "");
        const u = new URL(url.origin + "/api/" + rel);
        if (uid && !u.searchParams.get("access_token")) u.searchParams.set("access_token", url.searchParams.get("access_token"));
        try {
          const r = await handler.fetch(new Request(u.toString(), { method: "GET" }), env);
          let b = null;
          try { b = await r.json(); } catch (e) {}
          out.push({ code: r.status, body: b, ETag: "" });
        } catch (e) {
          out.push({ code: 500, body: null, ETag: "" });
        }
      }
      return J({ kind: "batchresponses", array: out });
    }

    // ---- config / misc ----
    if (seg[0] === "clientconfig") return J({ kind: "clientconfig", cdnUrl: url.origin, primaryCdnUrl: url.origin, altCdnUrls: [url.origin], rootUrl: url.origin });
    if (seg[0] === "ticks" || seg[0] === "logcrash" || seg[0] === "bug") return J({});
    if (seg[0] === "logout") return J({});
    if (seg[0] === "notifications" || seg[0] === "notificationslong") return J(emptyList());

    // ---- me ----
    if (seg[0] === "me" || (me && seg[0] === me.id && seg.length > 1 && ["settings"].includes(seg[1]))) {
      if (!me) return J({ error: "not signed in" }, 401);
      const sub = seg[0] === "me" ? seg[1] : seg[1];
      if (!sub) return J(userJson(me));
      if (sub === "settings") {
        const cur = JSON.parse(me.settings || "{}");
        if (method === "POST") {
          Object.assign(cur, body);
          await env.DB.prepare("UPDATE users SET settings=? WHERE id=?").bind(JSON.stringify(cur), me.id).run();
        }
        return J(Object.assign({ kind: "usersettings", nickname: me.name, aboutme: me.about, userid: me.id }, cur));
      }
      if (sub === "scripts" && method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM scripts WHERE userid=? ORDER BY time DESC LIMIT ? OFFSET ?").bind(me.id, count + 1, offset).all();
        return J(await listOf(results));
      }
      return method === "GET" ? J(emptyList()) : J({});
    }

    // ---- scripts ----
    if (seg[0] === "scripts" && seg.length === 1) {
      if (method === "POST") {
        if (!me) return J({ error: "not signed in" }, 401);
        const text = String(body.text || "");
        if (!text || text.length > 1500000) return J({ error: "bad or too large script text" }, 400);
        const id = rid(8);
        const rootid = body.baseid
          ? ((await env.DB.prepare("SELECT rootid FROM scripts WHERE id=?").bind(body.baseid).first()) || {}).rootid || id
          : id;
        const row = {
          id, userid: me.id, name: String(body.name || "unnamed").slice(0, 200),
          description: String(body.description || "").slice(0, 5000), icon: String(body.icon || ""),
          iconbackground: String(body.iconbackground || ""), baseid: body.baseid || null, rootid,
          ishidden: body.ishidden ? 1 : 0, islibrary: body.islibrary ? 1 : 0, editor: String(body.editor || ""),
          platforms: JSON.stringify(body.userplatform || []), meta: JSON.stringify(body.meta || {}), text, time: now(),
        };
        await env.DB.prepare("INSERT INTO scripts(id,userid,name,description,icon,iconbackground,baseid,rootid,ishidden,islibrary,editor,platforms,meta,text,time) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
          .bind(row.id, row.userid, row.name, row.description, row.icon, row.iconbackground, row.baseid, row.rootid, row.ishidden, row.islibrary, row.editor, row.platforms, row.meta, row.text, row.time).run();
        return J(scriptJson(row, me.name));
      }
      const { results } = await env.DB.prepare("SELECT * FROM scripts WHERE ishidden=0 ORDER BY time DESC LIMIT ? OFFSET ?").bind(count + 1, offset).all();
      return J(await listOf(results));
    }

    // ---- /api/:id[/text|/scripts] for scripts and users ----
    if (seg.length >= 1) {
      const id = seg[0];
      const s = await env.DB.prepare("SELECT * FROM scripts WHERE id=?").bind(id).first();
      if (s) {
        if (s.ishidden && s.userid !== uid) return J({ error: "not found" }, 404);
        if (!seg[1] && method === "GET") return J((await scriptsWithNames(env, [s]))[0]);
        if (seg[1] === "text") return new Response(s.text, { headers: { "content-type": "text/plain; charset=utf-8", "access-control-allow-origin": "*" } });
        if (seg[1] === "base" || seg[1] === "scripts" || seg[1] === "successors") return J(emptyList());
        if (!seg[1] && method === "POST") {
          if (s.userid !== uid) return J({ error: "forbidden" }, 403);
          if (typeof body.ishidden === "boolean") await env.DB.prepare("UPDATE scripts SET ishidden=? WHERE id=?").bind(body.ishidden ? 1 : 0, id).run();
          return J((await scriptsWithNames(env, [await env.DB.prepare("SELECT * FROM scripts WHERE id=?").bind(id).first()]))[0]);
        }
        if (!seg[1] && method === "DELETE") {
          if (s.userid !== uid) return J({ error: "forbidden" }, 403);
          await env.DB.prepare("DELETE FROM scripts WHERE id=?").bind(id).run();
          return J({});
        }
        return method === "GET" ? J(emptyList()) : J({});
      }
      const u = await env.DB.prepare("SELECT * FROM users WHERE id=?").bind(id).first();
      if (u) {
        if (!seg[1]) return J(userJson(u));
        if (seg[1] === "scripts") {
          const { results } = await env.DB.prepare("SELECT * FROM scripts WHERE userid=? AND (ishidden=0 OR userid=?) ORDER BY time DESC LIMIT ? OFFSET ?").bind(u.id, uid || "", count + 1, offset).all();
          return J(await listOf(results));
        }
        return method === "GET" ? J(emptyList()) : J({});
      }
    }

    // ---- everything else from the old API: empty/no-op ----
    return method === "GET" ? J(emptyList()) : J({});
  },
};

export default handler;
