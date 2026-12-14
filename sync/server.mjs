#!/usr/bin/env node
// Serves the dashboard at http://localhost:4848 and runs the Notion sync on demand
// (Sync button) and automatically every 20 minutes on weekdays between 5am and 6pm local time.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fetchNews } from "./news.mjs";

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
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/news") {
    getNews(url.searchParams.has("force")).then((d) => json(res, 200, d)).catch((e) => json(res, 502, { error: e.message }));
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
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Trading dashboard: http://localhost:${PORT}`);
  runSync();
  setInterval(() => {
    const d = new Date();
    if (d.getDay() >= 1 && d.getDay() <= 5 && d.getHours() >= 5 && d.getHours() < 18) runSync();
  }, 20 * 60 * 1000);
});
