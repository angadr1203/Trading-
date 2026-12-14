// Market briefing: Claude reads the collected headlines and this week's economic calendar,
// checks details with web search, and writes the 20 most important things moving NQ / ES,
// each with a headline, a short explanation and why it matters. Saved to data/briefing-data.js.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(here, "..", "dashboard", "data");
const CFG = JSON.parse(fs.readFileSync(path.join(here, "config.json"), "utf8"));
const MODEL = CFG.briefing?.model || CFG.review?.model || "claude-opus-5-5";
const SEARCHES = CFG.briefing?.maxWebSearches ?? 8;

export function loadEnv() {
  const file = path.join(here, ".env");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]] && m[2] !== "") process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const CATS = ["fed", "data", "policy", "earnings", "tech", "market"];
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["overview", "items"],
  properties: {
    overview: { type: "string", description: "2-3 sentences: the overall picture for NQ / ES right now." },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["headline", "summary", "whyItMatters", "category", "importance", "when", "sources"],
        properties: {
          headline: { type: "string" },
          summary: { type: "string" },
          whyItMatters: { type: "string" },
          category: { type: "string", enum: CATS },
          importance: { type: "integer", description: "1 (minor) to 5 (can move the index on its own)" },
          when: { type: "string", description: "Scheduled time in ET for upcoming events, or when it happened; empty if not applicable" },
          sources: { type: "array", items: { type: "object", additionalProperties: false, required: ["name", "url"], properties: { name: { type: "string" }, url: { type: "string" } } } },
        },
      },
    },
  },
};

const SYSTEM = `You are the markets editor for a Nasdaq 100 (NQ) and S&P 500 (ES) futures day trader. Each morning they read your briefing instead of researching the news themselves.

Write the 20 most important things happening in the world and in financial markets right now that can move NQ and ES today and this week, ranked by likely impact on the index futures.

What belongs: the Fed and other central banks (decisions, speakers, minutes, rate expectations), economic data (released and scheduled: CPI, PPI, PCE, jobs, claims, GDP, retail sales, ISM, sentiment), Treasury yields and auctions, the dollar, oil, geopolitics and policy (tariffs, sanctions, conflicts, elections, government shutdowns, regulation), mega-cap and AI / semiconductor news and earnings that move the index (Nvidia, Apple, Microsoft, Amazon, Alphabet, Meta, Tesla, Broadcom and similar), index rebalances, overnight futures and global markets, volatility and positioning.
What does not: single-stock stories that cannot move the index, personal finance, opinion and listicles, "should you buy" pieces, crypto unless it is moving equities, press releases.

Rules:
- Use the candidate headlines and economic calendar below as leads. Use web search to confirm facts and get the numbers (actual vs forecast, rate levels, % moves, dates). Search for anything important that the leads miss (overnight session, Fed speakers today, scheduled data this week).
- Merge duplicate stories into one item.
- Each item: a plain headline (max 12 words); a summary of 2-3 sentences saying what happened or what is scheduled, with concrete figures; one sentence on why it matters for NQ / ES; the category; importance 1-5; when (ET) if it is a scheduled event; 1-3 sources with real URLs from your search results or the leads.
- Facts only. Do not predict direction. If something is unconfirmed or a rumour, say so. Never invent numbers, quotes or dates.
- Write for a trader reading quickly before the open: short, specific, no filler.`;

const fmtET = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" });

export async function buildBriefing({ news, calendar, log = () => {} }) {
  loadEnv();
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic();
  const now = Date.now();
  const leads = (news?.items || []).slice(0, 120).map((n) => `- [${fmtET(n.time)} ET · ${n.publisher}] ${n.title}${n.desc ? " — " + n.desc.slice(0, 220) : ""} (${n.link})`).join("\n");
  const events = (calendar?.events || [])
    .filter((e) => e.country === "USD" && ["High", "Medium"].includes(e.impact) && e.date && Math.abs(Date.parse(e.date) - now) < 6 * 864e5)
    .map((e) => `- ${fmtET(e.date)} ET · ${e.impact === "High" ? "RED" : "ORANGE"} · ${e.title} · forecast ${e.forecast || "—"} · previous ${e.previous || "—"}${e.actual ? " · actual " + e.actual : ""}`).join("\n");
  const today = new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const userText = `Today is ${today}, ${fmtET(now)} ET.\n\n## Economic calendar (USD, red and orange folders, this week)\n${events || "(not available — search for this week's US data and Fed events)"}\n\n## Candidate headlines (newest first)\n${leads || "(none collected — rely on web search)"}\n\nResearch, then write the briefing: an overview of the current picture, then the 20 items ranked by importance.`;

  // Step 1: research and write (web search runs on Anthropic's side)
  const messages = [{ role: "user", content: userText }];
  let res;
  for (let i = 0; i < 6; i++) {
    res = await client.beta.messages.create({
      model: MODEL, max_tokens: 16000, system: SYSTEM, messages,
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: SEARCHES }],
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    });
    if (res.stop_reason === "refusal") throw new Error("the model declined to write the briefing");
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  const draft = res.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
  if (!draft) throw new Error("empty briefing draft");
  log(`briefing: draft written (${res.usage?.server_tool_use?.web_search_requests ?? "?"} web searches)`);

  // Step 2: structure it
  const out = await client.beta.messages.create({
    model: MODEL, max_tokens: 16000,
    system: "Convert the briefing into the JSON schema. Keep every item, its order, wording, figures and source URLs. Do not add facts.",
    messages: [{ role: "user", content: draft }],
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
  });
  if (out.stop_reason === "refusal") throw new Error("the model declined to format the briefing");
  const json = JSON.parse(out.content.filter((b) => b.type === "text").map((b) => b.text).join(""));
  json.items = (json.items || []).slice(0, 20).map((it, i) => ({ ...it, rank: i + 1, category: CATS.includes(it.category) ? it.category : "market", importance: Math.max(1, Math.min(5, it.importance || 3)) }));
  const briefing = { ...json, at: new Date().toISOString(), model: MODEL };
  const f = path.join(DATA, "briefing-data.js");
  fs.writeFileSync(f + ".tmp", `window.TJ_BRIEFING = ${JSON.stringify(briefing)};\n`);
  fs.renameSync(f + ".tmp", f);
  log(`briefing: ${briefing.items.length} items saved`);
  return briefing;
}

export function readBriefing() {
  const f = path.join(DATA, "briefing-data.js");
  if (!fs.existsSync(f)) return null;
  const t = fs.readFileSync(f, "utf8");
  try { return JSON.parse(t.slice(t.indexOf("=") + 1).trim().replace(/;\s*$/, "")); } catch { return null; }
}
