#!/usr/bin/env node
// Trading dashboard sync: Notion journal + notes -> dashboard/data/*.js, chart images -> dashboard/media/,
// ForexFactory red/orange folder news, Claude daily review.
// Usage: node sync.mjs [--full] [--skip-notion] [--skip-calendar] [--skip-news] [--skip-review]
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { fetchNews } from "./news.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "..");
const DASH = path.join(ROOT, "dashboard");
const DATA = path.join(DASH, "data");
const MEDIA = path.join(DASH, "media");
const CACHE = path.join(here, "cache");
const args = new Set(process.argv.slice(2));
const FULL = args.has("--full");

loadEnv(path.join(here, ".env"));
const CFG = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
for (const d of [DATA, MEDIA, CACHE, path.join(CACHE, "pages")]) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]] && m[2] !== "") process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

function writeJs(name, varName, obj) {
  const file = path.join(DATA, name);
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, `window.${varName} = ${JSON.stringify(obj)};\n`);
  fs.renameSync(tmp, file);
  log("wrote", path.relative(ROOT, file), `(${(fs.statSync(file).size / 1024).toFixed(0)} KB)`);
}

function readJs(name) {
  const file = path.join(DATA, name);
  if (!fs.existsSync(file)) return null;
  const txt = fs.readFileSync(file, "utf8");
  const i = txt.indexOf("=");
  try { return JSON.parse(txt.slice(i + 1).trim().replace(/;\s*$/, "")); } catch { return null; }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- Notion
const NOTION_VERSION = "2025-09-03";
async function notion(method, endpoint, body) {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch("https://api.notion.com/v1/" + endpoint, {
      method,
      headers: {
        Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 429 || res.status >= 500) {
      const wait = Number(res.headers.get("retry-after") || 1 + attempt) * 1000;
      await sleep(wait);
      continue;
    }
    const json = await res.json();
    if (!res.ok) throw new Error(`Notion ${method} ${endpoint}: ${res.status} ${json.code} ${json.message}`);
    return json;
  }
  throw new Error(`Notion ${endpoint}: too many retries`);
}

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function rt(arr = []) {
  return arr
    .map((t) => {
      let s = esc(t.plain_text).replace(/\n/g, "<br>");
      const a = t.annotations || {};
      if (a.code) s = `<code>${s}</code>`;
      if (a.bold) s = `<b>${s}</b>`;
      if (a.italic) s = `<i>${s}</i>`;
      if (a.strikethrough) s = `<s>${s}</s>`;
      if (a.underline) s = `<u>${s}</u>`;
      if (a.color && a.color !== "default") s = `<span class="nc-${a.color}">${s}</span>`;
      const href = t.href || t.text?.link?.url;
      if (href) s = `<a href="${esc(href)}" target="_blank" rel="noopener">${s}</a>`;
      return s;
    })
    .join("");
}
const plain = (arr = []) => arr.map((t) => t.plain_text).join("");

function extFromUrl(u, fallback = ".png") {
  try {
    const p = new URL(u).pathname;
    const e = path.extname(decodeURIComponent(p)).toLowerCase();
    return e && e.length <= 6 ? e : fallback;
  } catch { return fallback; }
}

async function download(url, key, fallbackExt) {
  if (!url) return null;
  const ext = extFromUrl(url, fallbackExt);
  const name = crypto.createHash("sha1").update(key).digest("hex").slice(0, 16) + ext;
  const out = path.join(MEDIA, name);
  if (fs.existsSync(out) && fs.statSync(out).size > 0) return "media/" + name;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
    return "media/" + name;
  } catch (e) {
    log("  image download failed", key, e.message);
    return url.includes("amazonaws") ? null : url; // signed Notion URLs expire, keep external ones
  }
}

async function fileObj(f, key, ext) {
  if (!f) return null;
  if (f.type === "external") return f.external.url;
  if (f.type === "file") return download(f.file.url, key, ext);
  if (f.type === "file_upload") return null;
  return null;
}

async function listChildren(id) {
  const out = [];
  let cursor;
  do {
    const r = await notion("GET", `blocks/${id}/children?page_size=100${cursor ? "&start_cursor=" + cursor : ""}`);
    out.push(...r.results);
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor);
  return out;
}

// Converts Notion blocks to a compact tree the dashboard renders. Child pages are collected separately.
async function convertBlocks(id, childPages, depth = 0) {
  const raw = await listChildren(id);
  const out = [];
  for (const b of raw) {
    const t = b.type;
    const v = b[t] || {};
    const node = { t };
    switch (t) {
      case "paragraph": node.t = "p"; node.html = rt(v.rich_text); break;
      case "heading_1": case "heading_2": case "heading_3": case "heading_4":
        node.t = "h" + t.slice(-1); node.html = rt(v.rich_text); node.toggle = !!v.is_toggleable; node.color = v.color; break;
      case "bulleted_list_item": node.t = "bul"; node.html = rt(v.rich_text); break;
      case "numbered_list_item": node.t = "num"; node.html = rt(v.rich_text); break;
      case "to_do": node.t = "todo"; node.html = rt(v.rich_text); node.checked = !!v.checked; break;
      case "toggle": node.html = rt(v.rich_text); break;
      case "quote": node.html = rt(v.rich_text); break;
      case "callout": node.html = rt(v.rich_text); node.icon = v.icon?.emoji || ""; break;
      case "code": node.html = esc(plain(v.rich_text)); node.lang = v.language; break;
      case "divider": node.t = "hr"; break;
      case "equation": node.html = esc(v.expression); break;
      case "image": node.t = "img"; node.src = await fileObj(v, b.id, ".png"); node.caption = rt(v.caption); break;
      case "pdf": case "file": case "video": case "audio":
        node.t = t === "pdf" ? "pdf" : "file"; node.src = await fileObj(v, b.id, t === "pdf" ? ".pdf" : ".bin");
        node.name = v.name || plain(v.caption) || (t === "pdf" ? "PDF" : "File"); break;
      case "bookmark": case "embed": case "link_preview": node.t = "link"; node.href = v.url; node.caption = rt(v.caption); break;
      case "child_page": node.t = "page"; node.id = b.id; node.title = v.title; childPages.push({ id: b.id, title: v.title }); break;
      case "child_database": node.t = "db"; node.title = v.title; break;
      case "link_to_page": node.t = "pagelink"; node.id = v.page_id; break;
      case "table": node.t = "table"; node.header = v.has_column_header; break;
      case "table_row": node.t = "tr"; node.cells = (v.cells || []).map(rt); break;
      case "column_list": case "column": case "synced_block": break;
      default: node.t = "unsupported"; node.kind = t;
    }
    if (b.has_children && t !== "child_page" && t !== "child_database" && depth < 6) {
      node.children = await convertBlocks(b.id, childPages, depth + 1);
    }
    out.push(node);
  }
  return out;
}

function blocksText(blocks = [], acc = []) {
  for (const b of blocks) {
    if (b.html) acc.push(b.html.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'));
    if (b.cells) acc.push(b.cells.join(" | ").replace(/<[^>]+>/g, ""));
    if (b.children) blocksText(b.children, acc);
  }
  return acc;
}

function blocksImages(blocks = [], acc = []) {
  for (const b of blocks) {
    if (b.t === "img" && b.src) acc.push(b.src);
    if (b.children) blocksImages(b.children, acc);
  }
  return acc;
}

async function pageWithBlocks(page) {
  const cacheFile = path.join(CACHE, "pages", page.id + ".json");
  if (!FULL && fs.existsSync(cacheFile)) {
    const c = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
    if (c.edited === page.last_edited_time) return c;
  }
  const childPages = [];
  const blocks = await convertBlocks(page.id, childPages);
  const c = { edited: page.last_edited_time, blocks, childPages };
  fs.writeFileSync(cacheFile, JSON.stringify(c));
  return c;
}

async function iconOf(page) {
  const i = page.icon;
  if (!i) return null;
  if (i.type === "emoji") return { emoji: i.emoji };
  if (i.type === "external") return { url: i.external.url };
  if (i.type === "file") return { url: await download(i.file.url, page.id + "-icon", ".png") };
  if (i.type === "custom_emoji") return { url: i.custom_emoji?.url };
  return null;
}

function prop(p) {
  if (!p) return null;
  switch (p.type) {
    case "title": return plain(p.title).trim();
    case "rich_text": return plain(p.rich_text).trim() || null;
    case "number": return p.number;
    case "select": return p.select?.name ?? null;
    case "status": return p.status?.name ?? null;
    case "multi_select": return p.multi_select.map((o) => o.name);
    case "checkbox": return p.checkbox;
    case "date": return p.date?.start ?? null;
    case "formula": return p.formula?.[p.formula.type] ?? null;
    case "url": return p.url;
    default: return null;
  }
}

async function syncJournal() {
  const rows = [];
  let cursor;
  do {
    const r = await notion("POST", `data_sources/${CFG.notion.journalDataSourceId}/query`, {
      page_size: 100,
      start_cursor: cursor,
      sorts: [{ property: "Date", direction: "ascending" }],
    });
    rows.push(...r.results);
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor);
  log(`journal: ${rows.length} pages`);

  const entries = [];
  for (const page of rows) {
    const P = page.properties;
    const c = await pageWithBlocks(page);
    const outcome = [];
    for (const [i, f] of (P["Daily Outcome"]?.files || []).entries()) {
      const src = await fileObj(f, page.id + "-outcome-" + i, ".png");
      if (src) outcome.push(src);
    }
    entries.push({
      id: page.id,
      url: page.url,
      title: prop(P.Name) || "Untitled",
      date: prop(P.Date),
      pnlFormula: prop(P["P&L"]),
      result: prop(P.Result),
      model: prop(P.Model),
      rr: prop(P["R:R"]),
      rMultiple: prop(P["R Multiple"]),
      trades: prop(P["Trades Taken"]),
      session: prop(P.Session) || [],
      profile: prop(P["Daily Profile"]),
      po3: prop(P["10am PO3"] || P["PO3 Model"]),
      bias: prop(P.Bias),
      biasCorrect: prop(P["Bias Correct"]),
      poi: prop(P.POI) || [],
      levels: prop(P["Key Levels"]) || [],
      entry: prop(P.Entry) || [],
      account: prop(P.Account),
      grade: prop(P.Grade),
      rulesFollowed: prop(P["Rules Followed"]),
      emotion: prop(P["Emotion (1-5)"]),
      mistakes: prop(P.Mistakes) || [],
      lesson: prop(P.Lesson),
      notionReview: prop(P["Dashboard Review"]),
      // My Trading Framework columns; fwPush marks pages the framework's "Send to Notion" button created
      fwPush: /^Framework · /.test(prop(P.Name) || "") || undefined,
      fw: prop(P["Execution Model"]) ? { model: prop(P["Execution Model"]), mnsr: prop(P["MNSR Levels"]), ob: prop(P["Order Block"]), smt: prop(P["SMT / SSMT"]) || [], rbos: prop(P.RBOS), away: prop(P["Away From Protected"]), tow: prop(P["Towards Unprotected"]) } : undefined,
      outcome,
      blocks: c.blocks,
      edited: page.last_edited_time,
      created: page.created_time,
    });
    process.stdout.write(".");
  }
  process.stdout.write("\n");
  return entries;
}

async function syncPageTree(rootId, rootSection) {
  const pages = [];
  const seen = new Set();
  async function walk(id, parentId, trail) {
    if (seen.has(id)) return;
    seen.add(id);
    let page;
    try { page = await notion("GET", `pages/${id}`); } catch (e) { log("  skip page", id, e.message); return; }
    const title = Object.values(page.properties || {}).find((p) => p.type === "title");
    const name = title ? plain(title.title).trim() : "Untitled";
    const c = await pageWithBlocks(page);
    const path2 = [...trail, name];
    const low = path2.join(" / ").toLowerCase();
    const section = rootSection || (low.includes("lit practice") ? "practice" : /ursus|lit x amd|\blit\b/.test(low) ? "lit" : "study");
    pages.push({ id, parent: parentId, title: name, path: path2, section, url: page.url, icon: await iconOf(page), blocks: c.blocks, edited: page.last_edited_time, created: page.created_time });
    for (const ch of c.childPages) await walk(ch.id, id, path2);
  }
  await walk(rootId, null, []);
  return pages;
}

async function syncNotion() {
  if (!process.env.NOTION_TOKEN) { log("NOTION_TOKEN missing -> skipping Notion (see sync/.env.example)"); return null; }
  const journal = await syncJournal();
  const notes = await syncPageTree(CFG.notion.tradingNotesPageId, null);
  log(`notes: ${notes.length} pages`);
  const rules = (await syncPageTree(CFG.notion.rulesPageId, "rules"));
  const checklist = (await syncPageTree(CFG.notion.checklistPageId, "checklist"));
  const data = {
    syncedAt: new Date().toISOString(),
    journalDatabaseUrl: CFG.notion.journalDatabaseUrl,
    journal,
    notes,
    rules,
    checklist,
  };
  writeJs("notion-data.js", "TJ_DATA", data);
  return data;
}

const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// ---------------------------------------------------------------- Economic calendar (ForexFactory weekly JSON)
async function syncCalendar() {
  const out = { syncedAt: new Date().toISOString(), source: "ForexFactory (faireconomy.media)", events: [] };
  for (const w of ["thisweek", "nextweek"]) {
    try {
      const res = await fetch(`https://nfs.faireconomy.media/ff_calendar_${w}.json`, { headers: { "User-Agent": "Mozilla/5.0" } });
      if (!res.ok) throw new Error(res.status);
      const ev = await res.json();
      out.events.push(...ev.map((e) => ({ title: e.title, country: e.country, date: e.date, impact: e.impact, forecast: e.forecast, previous: e.previous, actual: e.actual ?? null })));
    } catch (e) { if (w === "thisweek") log("calendar fetch failed:", e.message); }
  }
  const prev = readJs("calendar-data.js");
  if (!out.events.length && prev?.events?.length) { log("calendar: keeping previous data"); return prev; }
  writeJs("calendar-data.js", "TJ_CALENDAR", out);
  return out;
}

// ---------------------------------------------------------------- Claude daily review
function parsePnl(title) {
  const s = String(title || "").replace(/_/g, "-");
  const m = s.match(/([+-])?\s*\$\s*(-)?\s*([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  const n = Number(m[3].replace(/,/g, ""));
  return m[1] === "-" || m[2] === "-" ? -n : n;
}

function mediaToImageBlock(src) {
  if (!src || !src.startsWith("media/")) return null;
  const file = path.join(DASH, src);
  if (!fs.existsSync(file)) return null;
  const size = fs.statSync(file).size;
  if (size > 3.7 * 1024 * 1024) return null;
  const ext = path.extname(file).toLowerCase();
  const media_type = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".webp": "image/webp" }[ext];
  if (!media_type) return null;
  return { type: "image", source: { type: "base64", media_type, data: fs.readFileSync(file).toString("base64") } };
}

const REVIEW_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["grade", "score", "headline", "summary", "rulesFollowed", "rulesBroken", "analysis", "execution", "psychology", "lit", "wentWell", "improve", "tomorrowFocus", "mistakeTags"],
  properties: {
    grade: { type: "string", enum: ["A+", "A", "B", "C", "F"] },
    score: { type: "integer" },
    headline: { type: "string" },
    summary: { type: "string" },
    rulesFollowed: { type: "array", items: { type: "string" } },
    rulesBroken: { type: "array", items: { type: "string" } },
    analysis: { type: "string" },
    execution: { type: "string" },
    psychology: { type: "string" },
    lit: { type: "string" },
    wentWell: { type: "array", items: { type: "string" } },
    improve: { type: "array", items: { type: "string" } },
    tomorrowFocus: { type: "string" },
    mistakeTags: { type: "array", items: { type: "string" } },
  },
};

async function syncReviews(data, calendar, news) {
  if (!data) return;
  const hasCreds = process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || fs.existsSync(path.join(process.env.HOME || process.env.USERPROFILE || "", ".config", "anthropic"));
  if (!hasCreds) { log("No Anthropic credentials -> skipping automatic review (dashboard still shows its rule-based review)"); return; }
  let Anthropic;
  try { ({ default: Anthropic } = await import("@anthropic-ai/sdk")); } catch { log("Run `npm install` in sync/ to enable the automatic review"); return; }
  const client = new Anthropic();
  const store = readJs("reviews.js") || { reviews: {}, briefs: {} };
  store.reviews ||= {}; store.briefs ||= {};

  const textOf = (p) => blocksText(p.blocks).join("\n");
  const noQT = (t) => t.split("\n").map((l) => l.split(/(?<=[.!?])\s+/).filter((x) => !/\bQT\b|quarterly theory/i.test(x)).join(" ")).filter((l) => l.trim()).join("\n");
  const edited = readJs("content.js"); // rules / checklist / models edited in the dashboard
  const listText = (secs) => (secs || []).map((x) => `${x.title}\n${(x.items || []).map((i) => "- " + i).join("\n")}`).join("\n");
  const rulesText = noQT(edited ? `Hard rules\n${(edited.rules || []).map((r) => "- " + r).join("\n")}\n${listText(edited.mindset)}` : data.rules.map(textOf).join("\n"));
  const checklistText = noQT(edited ? `Checklist\n${(edited.checklist || []).map((r) => "- " + r).join("\n")}\n${listText(edited.playbook)}` : data.checklist.map(textOf).join("\n"));
  const litText = data.notes.filter((n) => n.section !== "practice" && !/quarterly theory|\bQT\b/i.test(n.title)).map((n) => `# ${n.path.join(" / ")}\n${textOf(n)}`).join("\n\n").slice(0, 30000);
  const system = [
    "You are a strict, supportive trading coach reviewing one day of a futures trader's journal (NQ / MNQ, ES and YM used for SMT).",
    "The trader is learning LIT (liquidity inducement theory) combined with AMD / PO3, trades the 10am 4H PO3 model, and only uses order blocks, rejection blocks and OB chains as POIs.",
    "Confluences they mark themselves: 3:55pm ET 5m candle high and low, weekly, previous week and overnight volume profiles.",
    "Judge the day only against the trader's own rules, checklist and notes below. Quote their rules by wording when one was followed or broken.",
    "Be direct and specific to what is written and shown in the charts; do not invent prices or events that are not in the entry. Times in the journal are often Calgary time (ET minus 2h) when written as 7:xx-8:xx am.",
    "",
    "## Trader's rules and psychology\n" + rulesText,
    "## Trader's checklist and models\n" + checklistText,
    "## Trader's LIT / PO3 notes (excerpt)\n" + litText,
  ].join("\n");

  const cutoff = addDays(new Date().toISOString().slice(0, 10), -CFG.review.daysBack - 2);
  const targets = [
    ...data.journal.filter((e) => e.date && e.date >= cutoff).map((e) => ({ kind: "journal", item: e })),
    ...data.notes.filter((n) => n.section === "practice" && n.edited.slice(0, 10) >= cutoff).map((n) => ({ kind: "practice", item: n })),
  ];
  for (const { kind, item } of targets) {
    const text = textOf(item);
    const imgs = blocksImages(item.blocks).concat(item.outcome || []);
    if (text.trim().length < 40 && imgs.length === 0) continue;
    const prevRev = store.reviews[item.id];
    if (prevRev && prevRev.edited === item.edited) continue;
    const content = [];
    for (const src of imgs.slice(0, CFG.review.maxImages)) { const b = mediaToImageBlock(src); if (b) content.push(b); }
    const props = kind === "journal"
      ? { title: item.title, date: item.date, pnl: parsePnl(item.title), model: item.model, rr: item.rr, session: item.session, profile: item.profile, po3: item.po3, bias: item.bias, poi: item.poi, entry: item.entry, account: item.account, mistakes: item.mistakes, lesson: item.lesson }
      : { title: item.title, path: item.path.join(" / ") };
    content.push({
      type: "text",
      text: (kind === "journal"
        ? "Review this trading day. Grade the PROCESS (rules, patience, model alignment, risk), not the P&L.\n"
        : "This is a LIT practice / study page. Review the analysis against LIT x AMD concepts from the notes: were inducement, POI selection (OB/RB/chains only), accumulation validity, OTE/STDV and HTF narrative applied correctly? Grade understanding.\n") +
        `\nProperties: ${JSON.stringify(props)}\n\nJournal text:\n${text.slice(0, 40000)}`,
    });
    try {
      log(`review ${kind}: ${item.title} (${item.date || item.edited.slice(0, 10)}) with ${content.length - 1} images`);
      const res = await client.beta.messages.create({
        model: CFG.review.model,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "high", format: { type: "json_schema", schema: REVIEW_SCHEMA } },
        system,
        messages: [{ role: "user", content }],
      });
      if (res.stop_reason === "refusal") { log("  review declined"); continue; }
      const txt = res.content.filter((b) => b.type === "text").map((b) => b.text).join("");
      const review = JSON.parse(txt);
      store.reviews[item.id] = { kind, edited: item.edited, date: item.date || item.edited.slice(0, 10), title: item.title, model: res.model, review };
      writeJs("reviews.js", "TJ_REVIEWS", store);
      if (kind === "journal" && CFG.notion.writeReviewsBack && process.env.NOTION_TOKEN) {
        const summary = `${review.grade} (${review.score}/100) — ${review.headline}\n${review.summary}\nFocus: ${review.tomorrowFocus}`.slice(0, 1990);
        try {
          await notion("PATCH", `pages/${item.id}`, { properties: { "Dashboard Review": { rich_text: [{ type: "text", text: { content: summary } }] } } });
          // writing the property changes last_edited_time; keep the review keyed to the content we reviewed
          const fresh = await notion("GET", `pages/${item.id}`);
          store.reviews[item.id].edited = fresh.last_edited_time;
          const cacheFile = path.join(CACHE, "pages", item.id + ".json");
          if (fs.existsSync(cacheFile)) { const c = JSON.parse(fs.readFileSync(cacheFile, "utf8")); c.edited = fresh.last_edited_time; fs.writeFileSync(cacheFile, JSON.stringify(c)); }
          writeJs("reviews.js", "TJ_REVIEWS", store);
        } catch (e) { log("  could not write review to Notion:", e.message); }
      }
    } catch (e) {
      log("  review failed:", e.message);
    }
  }

  // Morning brief: once per trading day
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const wd = new Date(today + "T12:00:00Z").getUTCDay();
  if (wd >= 1 && wd <= 5 && !store.briefs[today]) {
    const todays = (calendar?.events || []).filter((e) => e.date?.slice(0, 10) === today && ["High", "Medium"].includes(e.impact) && (CFG.calendar.currencies || ["USD"]).includes(e.country));
    const lastReviews = Object.values(store.reviews).filter((r) => r.kind === "journal").sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 3);
    try {
      const res = await client.beta.messages.create({
        model: CFG.review.model,
        max_tokens: 4000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "medium" },
        system,
        messages: [{ role: "user", content: `Write today's pre-market brief for ${today} in under 170 words, plain text, no headings. Cover: news risk timing (ET) from this list ${JSON.stringify(todays)}, the headlines a NQ / ES trader should be aware of from this list ${JSON.stringify((news?.items || []).filter((n) => n.heads && Date.now() - n.time < 20 * 36e5).slice(0, 12).map((n) => n.title))}, and the one behavioural focus that the last reviews point to: ${JSON.stringify(lastReviews.map((r) => ({ date: r.date, focus: r.review.tomorrowFocus, broken: r.review.rulesBroken })))}. Do not predict direction.` }],
      });
      if (res.stop_reason !== "refusal") {
        store.briefs[today] = { text: res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim(), at: new Date().toISOString() };
        writeJs("reviews.js", "TJ_REVIEWS", store);
      }
    } catch (e) { log("brief failed:", e.message); }
  }
}

// ---------------------------------------------------------------- main
(async () => {
  let data = null, calendar = null;
  if (!args.has("--skip-notion")) {
    try { data = await syncNotion(); } catch (e) { log("Notion sync failed:", e.message); }
  }
  if (!data) data = readJs("notion-data.js");
  if (!args.has("--skip-calendar")) {
    try { calendar = await syncCalendar(); } catch (e) { log("Calendar sync failed:", e.message); }
  }
  let news = null;
  if (!args.has("--skip-news")) {
    try { news = await fetchNews({ log }); if (news.items.length) writeJs("news-data.js", "TJ_NEWS", news); else log("news: no headlines fetched, keeping previous"); } catch (e) { log("News failed:", e.message); }
  }
  if (!args.has("--skip-review")) {
    try { await syncReviews(data, calendar || readJs("calendar-data.js"), news || readJs("news-data.js")); } catch (e) { log("Review failed:", e.message); }
  }
  log("done");
})();
