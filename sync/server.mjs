#!/usr/bin/env node
// Serves the dashboard at http://localhost:4848 and runs the Notion sync on demand
// (Sync button) and automatically every 20 minutes on weekdays between 5am and 6pm local time.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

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

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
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
