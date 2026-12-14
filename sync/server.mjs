#!/usr/bin/env node
// Serves the dashboard at http://localhost:4848 and runs the Notion sync on demand
// (Sync button) and automatically every 20 minutes on weekdays between 5am and 6pm local time.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { fetchNews } from "./news.mjs";
import { buildBriefing, readBriefing, loadEnv } from "./briefing.mjs";
loadEnv();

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
// Claude market briefing: on a weekday schedule (config.json → briefing.timesET) and on demand
const CFG = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
const SLOTS = CFG.briefing?.timesET || ["07:30", "09:10"];
const brief = { running: false, error: null, at: null, done: {} };
const readData = (name) => { try { const t = fs.readFileSync(path.join(DASH, "data", name), "utf8"); return JSON.parse(t.slice(t.indexOf("=") + 1).trim().replace(/;\s*$/, "")); } catch { return null; } };
async function runBriefing() {
  if (brief.running) return false;
  brief.running = true; brief.error = null;
  try {
    const n = await getNews(false).catch(() => readData("news-data.js"));
    await buildBriefing({ news: n, calendar: readData("calendar-data.js"), log: (m) => console.log(m) });
    brief.at = new Date().toISOString();
  } catch (e) {
    brief.error = /Cannot find package/i.test(e.message) ? "needs-sdk" : /authentication|api key|apiKey|auth/i.test(e.message) ? "needs-key" : e.message;
    console.log("briefing failed:", e.message);
  } finally { brief.running = false; }
  return true;
}
function briefingTick() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  if (p.weekday === "Sat" || p.weekday === "Sun" || brief.error === "needs-key" || brief.error === "needs-sdk") return;
  const today = `${p.year}-${p.month}-${p.day}`, hm = `${p.hour % 24}`.padStart(2, "0") + ":" + p.minute;
  const due = SLOTS.filter((t) => t <= hm && hm < "16:00").pop();
  if (!due || brief.done[today + due]) return;
  const have = readBriefing();
  if (have && have.at && new Date(have.at) > new Date(Date.now() - 20 * 60000)) { brief.done[today + due] = true; return; }
  brief.done[today + due] = true;
  runBriefing();
}

const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/news") {
    getNews(url.searchParams.has("force")).then((d) => json(res, 200, d)).catch((e) => json(res, 502, { error: e.message }));
    return;
  }
  if (url.pathname === "/api/briefing") {
    if (req.method === "POST") runBriefing();
    return json(res, 200, { briefing: readBriefing(), running: brief.running, error: brief.error, slots: SLOTS });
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
  setTimeout(briefingTick, 60 * 1000);
  setInterval(briefingTick, 2 * 60 * 1000);
  setInterval(() => {
    const d = new Date();
    if (d.getDay() >= 1 && d.getDay() <= 5 && d.getHours() >= 5 && d.getHours() < 18) runSync();
  }, 20 * 60 * 1000);
});
