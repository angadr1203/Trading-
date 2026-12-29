// My Trading Framework: storage merge and the "Send to Notion" button.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = path.resolve(here, "..", "dashboard", "data", "framework.js");

export function readFramework() {
  try { const t = fs.readFileSync(FILE, "utf8"); return JSON.parse(t.slice(t.indexOf("=") + 1).trim().replace(/;\s*$/, "")); } catch { return null; }
}
// newest edit of each record wins, so the Mac and the phone can both be open (same rule as dashboard/framework.js)
export function mergeFramework(a, b) {
  a ||= {}; b ||= {};
  const o = { v: 1 };
  for (const k of ["days", "lect", "per"]) { o[k] = { ...(a[k] || {}) }; for (const [i, x] of Object.entries(b[k] || {})) if (!o[k][i] || (x.u || 0) > (o[k][i].u || 0)) o[k][i] = x; }
  for (const k of ["risk", "defs", "book", "year"]) o[k] = ((b[k]?.u || 0) >= (a[k]?.u || 0) ? b[k] : a[k]) || { u: 0 };
  const m = new Map((a.log || []).map((x) => [x.id, x]));
  for (const x of b.log || []) if (!m.has(x.id) || (x.u || 0) > (m.get(x.id).u || 0)) m.set(x.id, x);
  o.log = [...m.values()];
  return o;
}
export function saveFramework(obj) {
  if (!obj || !Array.isArray(obj.log) || typeof obj.days !== "object") throw new Error("not a framework record");
  const had = fs.existsSync(FILE), cur = readFramework();
  if (had && !cur) fs.copyFileSync(FILE, FILE + ".damaged"); // never overwrite an unreadable file silently
  const db = mergeFramework(cur, obj);
  fs.writeFileSync(FILE + ".tmp", `window.TJ_FRAMEWORK = ${JSON.stringify(db)};\n`); fs.renameSync(FILE + ".tmp", FILE);
  return db;
}

// journal columns the button may write, by Notion type
const T = {
  title: ["Name"], date: ["Date"], multi_select: ["Session", "SMT / SSMT", "Mistakes"],
  select: ["Execution Model", "Bias", "Account", "RBOS", "Result", "Grade", "Execution Quality"],
  checkbox: ["OTE Aligned", "Away From Protected", "Towards Unprotected", "Rules Followed"],
  number: ["Entry Price", "Stop Price", "Target Price", "Risk $", "Potential R:R", "R Multiple", "Trades Taken"],
  rich_text: ["QT Timing", "AMT Context", "Prev Week Profile", "Overnight Profile", "Prev RTH Profile", "MNSR Levels", "3:55 High / Low", "9:30 FP", "10:00 FP", "LITxAMD Narrative", "Protected Structure", "Unprotected Structure", "Liquidity Objective", "Order Block", "Lesson"],
};
const TYPE = Object.fromEntries(Object.entries(T).flatMap(([t, ks]) => ks.map((k) => [k, t])));
const rich = (s) => (String(s ?? "").match(/[\s\S]{1,1900}/g) || []).slice(0, 50).map((c) => ({ type: "text", text: { content: c } }));
export function toProperties(values) {
  const p = {};
  for (const [k, v] of Object.entries(values || {})) {
    const t = TYPE[k]; if (!t) continue;
    if (t === "title") p[k] = { title: rich(v) };
    else if (t === "rich_text") p[k] = { rich_text: rich(v) };
    else if (t === "number") p[k] = { number: typeof v === "number" && isFinite(v) ? v : null };
    else if (t === "checkbox") { if (v != null) p[k] = { checkbox: v === true }; }
    else if (t === "date") { if (/^\d{4}-\d\d-\d\d$/.test(v)) p[k] = { date: { start: v } }; }
    else if (t === "select") p[k] = { select: v ? { name: String(v) } : null };
    else if (t === "multi_select") p[k] = { multi_select: (Array.isArray(v) ? v : []).map((name) => ({ name: String(name) })) };
  }
  return p;
}
export async function pushToNotion({ pageId, values }) {
  let token = process.env.NOTION_TOKEN;
  if (!token) try { token = fs.readFileSync(path.join(here, ".env"), "utf8").match(/^\s*NOTION_TOKEN\s*=\s*["']?([^"'\s]+)/m)?.[1]; } catch {}
  if (!token) throw new Error("no NOTION_TOKEN in sync/.env");
  if (pageId && !/^[0-9a-f-]{32,36}$/i.test(pageId)) throw new Error("bad page id");
  const ds = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8")).notion.journalDataSourceId, properties = toProperties(values);
  if (!properties.Name || !properties.Date) throw new Error("name or date missing");
  const call = async (method, ep, body) => {
    const r = await fetch("https://api.notion.com/v1/" + ep, { method, headers: { Authorization: `Bearer ${token}`, "Notion-Version": "2025-09-03", "Content-Type": "application/json" }, body: JSON.stringify(body) }), j = await r.json();
    if (!r.ok) throw Object.assign(new Error(r.status === 403 ? "your Notion connection may only read. Turn on Insert content and Update content for it at notion.so/profile/integrations" : j.message || "error " + r.status), { status: r.status, archived: /archived/i.test(j.message || "") });
    return { id: j.id, url: j.url };
  };
  // an update never blanks a column: what you typed in Notion stays unless the terminal has a value for it
  const filled = Object.fromEntries(Object.entries(properties).filter(([, v]) => { const x = Object.values(v)[0]; return Array.isArray(x) ? x.length : x !== null; }));
  if (pageId) try { return await call("PATCH", "pages/" + pageId, { properties: filled }); } catch (e) { if (e.status !== 404 && !e.archived) throw e; } // page was deleted in Notion: make a new one
  return call("POST", "pages", { parent: { type: "data_source_id", data_source_id: ds }, properties });
}
