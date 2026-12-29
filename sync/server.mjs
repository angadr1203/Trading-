#!/usr/bin/env node
// Serves the dashboard at http://localhost:4848 and runs the Notion sync on demand
// (Sync button) and automatically every 20 minutes on weekdays between 5am and 6pm local time.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import os from "node:os";
import crypto from "node:crypto";
import { fetchNews } from "./news.mjs";
import { ICON_PNG } from "./icon.mjs";
import { saveFramework, pushToNotion } from "./framework.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const DASH = path.resolve(here, "..", "dashboard");
const PORT = Number(process.env.PORT || 4848);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp", ".svg": "image/svg+xml", ".pdf": "application/pdf", ".ico": "image/x-icon", ".woff2": "font/woff2" };

const state = { running: false, lastStart: null, lastEnd: null, lastOk: null, log: [] };

function runSync(extra = []) {
  if (state.running) return false;
  state.running = true;
  state.lastStart = new Date().toISOString();
  state.log = [];
  const p = spawn(process.execPath, [path.join(here, "sync.mjs"), ...extra], { cwd: here });
  const push = (d) => { state.log.push(...d.toString().split(/\r?\n/).filter(Boolean)); state.log = state.log.slice(-80); };
  p.stdout.on("data", push);
  p.stderr.on("data", push);
  p.on("close", (code) => { state.running = false; state.lastEnd = new Date().toISOString(); state.lastOk = code === 0; });
  return true;
}

// live headlines, cached for 5 minutes and mirrored to data/news-data.js for offline use
let news = { at: 0, data: null, pending: null };
async function getNews(force) {
  if (!force && news.data && Date.now() - news.at < 5 * 60 * 1000) return news.data;
  news.pending ||= fetchNews().then((d) => {
    if (d.items.length) {
      news = { at: Date.now(), data: d, pending: null };
      const f = path.join(DASH, "data", "news-data.js");
      fs.writeFileSync(f + ".tmp", `window.TJ_NEWS = ${JSON.stringify(d)};\n`); fs.renameSync(f + ".tmp", f);
    } else news.pending = null;
    return news.data || d;
  }).catch((e) => { news.pending = null; throw e; });
  return news.pending;
}
// Phone access: the server listens on the home network. Requests from this Mac pass straight
// through; any other device (phone, tablet) must enter the PIN once, then a cookie remembers it.
const PIN_FILE = path.join(here, "cache", "phone-pin.json");
function loadPin() {
  try { const p = JSON.parse(fs.readFileSync(PIN_FILE, "utf8")); if (p.pin && p.secret) return p; } catch {}
  const p = { pin: String(crypto.randomInt(0, 1e6)).padStart(6, "0"), secret: crypto.randomBytes(32).toString("hex") };
  fs.mkdirSync(path.dirname(PIN_FILE), { recursive: true }); fs.writeFileSync(PIN_FILE, JSON.stringify(p));
  return p;
}
let PIN = loadPin();
const token = () => crypto.createHmac("sha256", PIN.secret).update(PIN.pin).digest("hex");
const isLocal = (req) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
const authed = (req) => { const m = (req.headers.cookie || "").match(/(?:^|;\s*)ar15=([a-f0-9]+)/); return !!m && m[1].length === 64 && crypto.timingSafeEqual(Buffer.from(m[1]), Buffer.from(token())); };
const fails = new Map(); // ip -> { n, until }
function lanUrls() {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === "IPv4" && !i.internal).map((i) => i.address);
  let host = os.hostname(); if (!/\.local$/i.test(host)) host += ".local";
  return { host: `http://${host}:${PORT}`, ips: ips.map((ip) => `http://${ip}:${PORT}`), tailscale: ips.filter((ip) => /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)).map((ip) => `http://${ip}:${PORT}`) };
}
const LOGIN = (msg = "") => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="ar15.nq"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#0b0910"><title>ar15.nq</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 30% 10%,#3b1d72,#0b0910 60%);color:#f4f1ff;font:16px -apple-system,system-ui,sans-serif}form{width:min(320px,86vw);text-align:center}.l{width:64px;height:64px;border-radius:18px;margin:0 auto 18px;background:linear-gradient(135deg,#a78bfa,#7c3aed);display:grid;place-items:center;font:800 26px sans-serif}h1{font-size:22px;margin:0 0 6px}p{color:#a99fc4;font-size:14px;margin:0 0 22px}input{width:100%;box-sizing:border-box;padding:16px;border-radius:14px;border:1px solid #3a2f57;background:#160f26;color:#fff;font:600 28px ui-monospace,monospace;letter-spacing:10px;text-align:center}button{margin-top:14px;width:100%;padding:15px;border:0;border-radius:14px;background:#8b5cf6;color:#fff;font:600 16px sans-serif}.e{color:#fb7185;margin-top:14px;font-size:14px}</style></head>
<body><form method="post" action="/login"><div class="l">AR</div><h1>ar15.nq</h1><p>Enter the 6-digit PIN shown in Themes &amp; Settings on your Mac.</p><input name="pin" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" autofocus required><button>Open dashboard</button>${msg ? `<div class="e">${msg}</div>` : ""}</form></body></html>`;

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/apple-touch-icon.png" || url.pathname === "/icon.png") {
    res.writeHead(200, { "Content-Type": "image/png", "Cache-Control": "max-age=86400" }); return res.end(Buffer.from(ICON_PNG, "base64"));
  }
  const local = isLocal(req);
  if (!local && !authed(req)) {
    const ip = req.socket.remoteAddress, f = fails.get(ip) || { n: 0, until: 0 };
    if (url.pathname === "/login" && req.method === "POST") {
      let body = "";
      req.on("data", (c) => { body += c; if (body.length > 1000) req.destroy(); });
      req.on("end", () => {
        if (f.until > Date.now()) { res.writeHead(429, { "Content-Type": "text/html; charset=utf-8" }); return res.end(LOGIN("Too many wrong PINs. Try again in 15 minutes.")); }
        const pin = new URLSearchParams(body).get("pin") || "";
        if (pin === PIN.pin) {
          fails.delete(ip);
          res.writeHead(303, { Location: "/", "Set-Cookie": `ar15=${token()}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax` });
          return res.end();
        }
        f.n++; if (f.n >= 5) { f.until = Date.now() + 15 * 60000; f.n = 0; } fails.set(ip, f);
        res.writeHead(401, { "Content-Type": "text/html; charset=utf-8" }); res.end(LOGIN("Wrong PIN."));
      });
      return;
    }
    if (url.pathname.startsWith("/api/")) return json(res, 401, { error: "PIN required" });
    res.writeHead(401, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); return res.end(LOGIN());
  }
  if (url.pathname === "/login") { res.writeHead(303, { Location: "/" }); return res.end(); }
  if (url.pathname === "/api/phone") {
    if (!local) return json(res, 403, { error: "Only on the Mac" });
    if (req.method === "POST") { try { fs.unlinkSync(PIN_FILE); } catch {} PIN = loadPin(); }
    return json(res, 200, { pin: PIN.pin, ...lanUrls() });
  }
  if (url.pathname === "/api/news") {
    getNews(url.searchParams.has("force")).then((d) => json(res, 200, d)).catch((e) => json(res, 502, { error: e.message }));
    return;
  }
  // imported trades (CSV) are kept in data/trades.js so the Mac and the phone see the same journal
  if (url.pathname === "/api/trades" && req.method === "POST") {
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > 40e6) req.destroy(); else chunks.push(c); });
    req.on("end", () => {
      try {
        const obj = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!obj || !Array.isArray(obj.trades)) throw new Error("no trades");
        const f = path.join(DASH, "data", "trades.js");
        fs.writeFileSync(f + ".tmp", `window.TJ_TRADES = ${JSON.stringify(obj)};\n`); fs.renameSync(f + ".tmp", f);
        json(res, 200, { ok: true, trades: obj.trades.length });
      } catch (e) { json(res, 400, { error: e.message }); }
    });
    return;
  }
  // My Trading Framework: merged into data/framework.js; /notion writes one page to your journal when you press the button
  if ((url.pathname === "/api/framework" || url.pathname === "/api/framework/notion") && req.method === "POST") {
    if (!/^application\/json/.test(req.headers["content-type"] || "")) return json(res, 415, { error: "JSON only" });
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > 40e6) req.destroy(); else chunks.push(c); });
    req.on("end", async () => {
      try {
        const obj = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        json(res, 200, url.pathname.endsWith("/notion") ? await pushToNotion(obj) : { ok: true, db: saveFramework(obj) });
      } catch (e) { json(res, 400, { error: e.message }); }
    });
    return;
  }
  // trade screenshots: saved under media/uploads, named by their content hash
  if (url.pathname === "/api/upload" && req.method === "POST") {
    const ext = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/gif": ".gif" }[(req.headers["content-type"] || "").split(";")[0]];
    if (!ext) return json(res, 415, { error: "png, jpg, webp or gif only" });
    const chunks = []; let size = 0;
    req.on("data", (c) => { size += c.length; if (size > 15e6) req.destroy(); else chunks.push(c); });
    req.on("end", () => {
      const buf = Buffer.concat(chunks), name = crypto.createHash("sha1").update(buf).digest("hex").slice(0, 20) + ext, dir = path.join(DASH, "media", "uploads");
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name), buf);
      json(res, 200, { url: "media/uploads/" + name });
    });
    return;
  }
  if (url.pathname === "/api/content" && req.method === "POST") {
    let body = "";
    req.on("data", (c) => { body += c; if (body.length > 4e6) req.destroy(); });
    req.on("end", () => {
      try {
        const obj = JSON.parse(body);
        const f = path.join(DASH, "data", "content.js");
        fs.writeFileSync(f + ".tmp", `window.TJ_CONTENT = ${JSON.stringify(obj)};\n`); fs.renameSync(f + ".tmp", f);
        json(res, 200, { ok: true });
      } catch (e) { json(res, 400, { error: e.message }); }
    });
    return;
  }
  if (url.pathname === "/api/status") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    return res.end(JSON.stringify(state));
  }
  if (url.pathname === "/api/sync" && req.method === "POST") {
    const started = runSync(url.searchParams.get("full") ? ["--full"] : []);
    res.writeHead(started ? 202 : 409, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ started }));
  }
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  const file = path.normalize(path.join(DASH, rel));
  if (!file.startsWith(DASH) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); return res.end("Not found");
  }
  res.writeHead(200, {
    "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
    "Cache-Control": rel.startsWith("/media/") ? "max-age=31536000" : "no-store",
  });
  fs.createReadStream(file).pipe(res);
});

server.on("error", (e) => {
  if (e.code === "EADDRINUSE") { console.log(`Dashboard server already running on http://localhost:${PORT}`); process.exit(0); }
  throw e;
});
server.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`Trading dashboard: http://localhost:${PORT}  ·  phone (same Wi-Fi): ${lanUrls().host}  ·  PIN in Themes & Settings`);
  runSync();
  setInterval(() => {
    const d = new Date();
    if (d.getDay() >= 1 && d.getDay() <= 5 && d.getHours() >= 5 && d.getHours() < 18) runSync();
  }, 20 * 60 * 1000);
});
