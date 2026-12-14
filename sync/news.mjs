import { execFile } from "node:child_process";
import fsTop from "node:fs";
import pathTop from "node:path";
import { fileURLToPath as f2p } from "node:url";
// Market headlines relevant to NQ / ES: Yahoo Finance news for the indices, index futures and
// mega-caps, plus CNBC, MarketWatch, Federal Reserve and Google News RSS feeds (each source is
// optional: a source that fails is skipped). Every item is tagged with a category and a
// "heads up" flag for things that can move the index.

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36";
const YAHOO = ["^IXIC", "^GSPC", "NQ=F", "ES=F", "^NDX", "^DJI", "^VIX", "QQQ", "SPY", "^TNX", "TLT", "CL=F", "NVDA", "AAPL", "MSFT", "AMZN", "GOOGL", "META", "TSLA", "AVGO"];
const INDEX_SYMS = new Set(["^IXIC", "^GSPC", "NQ=F", "ES=F", "^NDX", "^DJI", "QQQ", "SPY"]);
const MACRO_SYMS = new Set(["^VIX", "^TNX", "TLT", "CL=F"]);
const RSS = [
  { name: "CNBC", url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", filter: true },
  { name: "CNBC", url: "https://www.cnbc.com/id/20910258/device/rss/rss.html", filter: true },
  { name: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_topstories", filter: true },
  { name: "MarketWatch", url: "https://feeds.content.dowjones.io/public/rss/mw_marketpulse", filter: true },
  { name: "Federal Reserve", url: "https://www.federalreserve.gov/feeds/press_all.xml", fed: true },
  ...["Nasdaq futures", "S&P 500 futures", "stock market today", "Federal Reserve Powell", "inflation CPI report", "jobs report payrolls"].map((q) => ({
    name: "Google News", url: `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:2d")}&hl=en-US&gl=US&ceid=US:en`, filter: true, google: true,
  })),
];

export const CATS = {
  fed: { label: "Fed & rates", re: /dot plot|warsh|\bfed\b|fomc|powell|federal reserve|rate cut|rate hike|interest rate|treasur(y|ies)|bond yield|yields?\b|\bwaller\b|\bwilliams\b|jefferson|\bbarr\b|bowman|goolsbee|logan|daly/i },
  data: { label: "Economic data", re: /(consumer|producer|import) prices|prices (fell|rose|rise|fall)|wage growth|labou?r market|layoffs? report|\bcpi\b|\bppi\b|inflation|\bpce\b|jobs report|payrolls?|nonfarm|unemployment|jobless claims|\bgdp\b|retail sales|\bism\b|\bpmi\b|consumer (sentiment|confidence)|housing starts|durable goods|jolts/i },
  policy: { label: "Policy & world", re: /tariff|trade war|trade deal|china|white house|trump|congress|senate|shutdown|debt ceiling|sanction|\bwar\b|missile|iran|israel|russia|ukraine|taiwan|opec|crude|\boil\b|election|executive order|export (ban|control)/i },
  earnings: { label: "Earnings", re: /earnings|guidance|quarterly (results|report)|beats? estimates|misses? estimates|revenue (forecast|outlook)|\bQ[1-4]\b results/i },
  tech: { label: "Big tech & AI", re: /nvidia|apple|microsoft|amazon|alphabet|google|\bmeta\b|tesla|broadcom|\bamd\b|\bai\b|artificial intelligence|chip|semiconductor|magnificent seven|mag 7|openai/i },
  market: { label: "Market", re: /./ },
};
const RELEVANT = /stock|market|nasdaq|s&p|dow|futures|wall street|index|equit|shares|rally|sell-?off|selloff|investor|fed|rate|yield|treasur|inflation|cpi|jobs|payroll|gdp|tariff|earnings|nvidia|apple|microsoft|tech|\bai\b|chip|oil|dollar|recession|economy|economic|powell|trader/i;
const JUNK = /jim cramer|should you buy|millionaire|retire(ment)?\b|dividend stock|how much more could you lose|\bi'm\b|\bmy \b|top \d+ stocks|best stocks? to|buy now|forever|motley|passive income|social security|\bcrypto\b.*\bbuy\b|zacks rank|\bportfolio\b.*\bbuy\b|could make you|smartest|no-brainer|\bdo you\b|\bcan you\b|lottery|credit card|mortgage rates? today|savings account/i;
const BLOCK_PUB = /globenewswire|pr newswire|business wire|accesswire|newsfile|stocktwits|beincrypto|motley fool|trefis|tikr|simply wall|24\/7 wall|investorplace|zacks|gurufocus|insider monkey|investorshub|validea|stocknews|marketbeat|benzinga.*(insights|pro)|finbold|the street pro|kiplinger|money\.com|usa today|gobankingrates|nerdwallet|verdict/i;
const TRUSTED = /reuters|bloomberg|wall street journal|wsj|financial times|cnbc|yahoo finance|marketwatch|barron|associated press|\bap\b|federal reserve|mt newswires|dow jones|investopedia|fortune|business insider|axios|the economist|new york times|washington post|politico|forexlive|fxstreet/i;
const STOCK_MOVE = /earnings|guidance|forecast|outlook|export|\bban\b|antitrust|probe|investigat|deal|acqui|merger|outage|downgrade|upgrade|price target|layoff|china|tariff|(shares|stock) (fall|rise|drop|jump|slide|surge|sink|soar|tumble|plunge)s?|record|trillion|valuation|sell-?off|rout/i;
const HEADS = /futures|sell-?off|plunge|tumble|sink|slump|surge|soar|spike|rall(y|ies)|record|crash|halt|downgrade|warning|shock|emergency|unexpected|hotter|cooler|hawkish|dovish|volatil/i;

const decode = (s) => String(s || "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, "")
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/\s+/g, " ").trim();
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, "i")); return m ? decode(m[1]) : ""; };

async function get(url, type = "text") {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: type === "json" ? "application/json" : "application/rss+xml, application/xml, text/xml, */*" }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return type === "json" ? r.json() : r.text();
}

async function fromYahoo(sym) {
  const d = await get(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(sym)}&newsCount=12&quotesCount=0&enableFuzzyQuery=false`, "json");
  return (d.news || []).map((n) => ({
    title: n.title, link: n.link, publisher: n.publisher, time: (n.providerPublishTime || 0) * 1000,
    tickers: (n.relatedTickers || []).slice(0, 5), thumb: n.thumbnail?.resolutions?.slice(-1)[0]?.url || "", source: "Yahoo Finance", index: INDEX_SYMS.has(sym), single: !INDEX_SYMS.has(sym) && !MACRO_SYMS.has(sym),
  }));
}
async function fromRss(src) {
  const xml = await get(src.url);
  return xml.split(/<item[\s>]/i).slice(1).map((it) => {
    let title = tag(it, "title"), publisher = src.name;
    if (src.google) { const s = tag(it, "source"); const m = title.match(/^(.*) - ([^-]+)$/); if (m) { title = m[1]; publisher = s || m[2]; } else if (s) publisher = s; }
    const date = tag(it, "pubDate") || tag(it, "dc:date") || tag(it, "updated");
    const desc = src.google ? "" : tag(it, "description").slice(0, 400);
    return { title, desc, link: tag(it, "link") || (it.match(/<link[^>]*href="([^"]+)"/) || [])[1] || "", publisher, time: Date.parse(date) || 0, tickers: [], thumb: "", source: src.name, fed: !!src.fed, filter: !!src.filter };
  });
}

export function categorize(title) {
  for (const [k, c] of Object.entries(CATS)) if (c.re.test(title)) return k;
  return "market";
}

export async function fetchNews({ log = () => {} } = {}) {
  const jobs = [...YAHOO.map((s) => ["Yahoo " + s, () => fromYahoo(s)]), ...RSS.map((s) => [s.name + " " + s.url.slice(8, 60), () => fromRss(s)])];
  const results = await Promise.allSettled(jobs.map(([, f]) => f()));
  const ok = [], failed = [];
  results.forEach((r, i) => (r.status === "fulfilled" ? ok.push(...r.value) : failed.push(jobs[i][0])));
  if (failed.length) log(`news: ${failed.length} of ${jobs.length} sources unavailable`);
  const now = Date.now(), seen = new Set(), items = [];
  for (const n of ok.sort((a, b) => b.time - a.time)) {
    if (!n.title || !n.link || !n.time) continue;
    const age = now - n.time;
    const cat0 = n.fed ? "fed" : categorize(n.title);
    if (age > (n.fed || cat0 === "fed" || cat0 === "data" ? 8 : 4) * 864e5 || age < -36e5) continue;
    if (JUNK.test(n.title) || BLOCK_PUB.test(n.publisher || "")) continue;
    if (/\?\s*$/.test(n.title) && !TRUSTED.test(n.publisher || "")) continue;
    if (n.single && !STOCK_MOVE.test(n.title)) continue;
    if (!n.fed && !n.index && (n.filter || n.source === "Yahoo Finance") && !RELEVANT.test(n.title)) continue;
    const key = n.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 70);
    if (seen.has(key)) continue;
    seen.add(key);
    const cat = cat0;
    items.push({ title: n.title, desc: n.desc || "", trusted: TRUSTED.test(n.publisher || ""), link: n.link, publisher: n.publisher, time: n.time, tickers: n.tickers, thumb: n.thumb, cat, heads: n.fed || ["fed", "data", "policy"].includes(cat) || HEADS.test(n.title) });
    if (items.length >= 200) break;
  }
  const top = await buildTop(items).catch(() => []);
  return { syncedAt: new Date().toISOString(), sources: jobs.length - failed.length, failed: failed.length, top, items, cats: Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, c.label])) };
}

// ---------------------------------------------------------------- Top 20 (free, no AI)
// Ranks the collected stories, drops opinion pieces and duplicates, reads a 2-3 sentence
// summary from each article page, and adds a one-line "why it matters" for NQ / ES.

const NOT_NEWS = /\?\s*$|^(why|how|what|is|are|can|should|will|here'?s|these|this|5|five|3|three|10|ten)\b|should you|stocks? to (buy|watch|own)|price target|\brating\b|upgrade|downgrade|reveals? (its|his|her)|strategy for 20|things (i|to)|prepare for|exchange-traded funds|etfs? (higher|lower)|sectors? (are|is) bouncing|looking a lot like|\bopinion\b|column|podcast|video:/i;
const BOOST = /\bfed\b|fomc|powell|rate (cut|hike|decision)|\bcpi\b|\bppi\b|\bpce\b|inflation|payrolls|jobs report|unemployment|\bgdp\b|yields?\b|treasur|tariff|nvidia|sell-?off|futures|nasdaq|s&p 500|volatility|\bvix\b|\boil\b|crude|dollar|recession|shutdown|nasdaq.100|rebalanc|central bank|boj|ecb|china|trillion|record/gi;
const WEIGHT = { fed: 6, data: 6, policy: 4, tech: 4, market: 3, earnings: 3 };
const WHY = [
  [/\bfed\b|fomc|powell|federal reserve|rate (cut|hike|decision)|central bank|boj|ecb|bank of (japan|england)/i, "Central-bank decisions set rate expectations and Treasury yields; NQ's long-duration tech is the most rate-sensitive part of the market."],
  [/\bcpi\b|\bppi\b|\bpce\b|inflation|(consumer|producer) prices/i, "Inflation data reprices Fed expectations and yields — usually the biggest scheduled volatility event for NQ and ES."],
  [/jobs|payrolls|nonfarm|unemployment|jobless claims|labou?r market|layoffs/i, "Labor data shifts rate-cut odds and yields; 8:30 ET releases often set the tone for the open."],
  [/\bgdp\b|retail sales|\bism\b|\bpmi\b|consumer (sentiment|confidence)|recession|economy/i, "Growth data moves recession and rate expectations, which drive index direction."],
  [/yields?\b|treasur|bond/i, "Rising yields pressure equity valuations, tech and NQ most; falling yields tend to support them."],
  [/dollar|currency|\byen\b/i, "Dollar strength tightens financial conditions and weighs on multinational earnings in the S&P 500."],
  [/\boil\b|crude|opec|brent|energy/i, "Oil feeds into inflation expectations and yields; sharp spikes are a risk-off signal for equities."],
  [/tariff|trade (war|deal|talks|tension|dispute)|sanction|\bwar\b|attack|missile|iran|israel|russia|ukraine|taiwan|middle east|gulf|geopolit|g20|summit|china/i, "Geopolitical and trade shocks drive risk-off moves and volatility across the index futures."],
  [/shutdown|congress|senate|white house|trump|election|regulat/i, "Policy uncertainty from Washington can move yields, the dollar and risk appetite."],
  [/nasdaq.100|rebalanc|index (change|reshuffle)|s&p 500 (addition|inclusion)/i, "Index changes force fund buying and selling in the affected names around the effective date."],
  [/nvidia|\bai\b|semiconductor|chip|micron|broadcom|\bamd\b|oracle|openai|anthropic/i, "AI and chip stocks are the largest weights in the Nasdaq 100; their moves drive NQ directly."],
  [/earnings|guidance|results/i, "Large-cap earnings move the index through their weight, and guidance sets sentiment for the sector."],
  [/apple|microsoft|amazon|alphabet|google|\bmeta\b|tesla/i, "Mega-caps are a large share of NQ and ES; a big move in one can move the whole index."],
  [/\bvix\b|volatil|fear gauge|sell-?off|correction|rout|plunge|tumble|crash/i, "Higher volatility means wider ranges and faster moves — size down and respect stops."],
  [/futures|stock market today|wall street|stocks|shares|markets?/i, "Sets the overnight tone and context going into the New York open."],
];
export const whyItMatters = (t) => (WHY.find(([re]) => re.test(t)) || [, "Broad market sentiment for NQ and ES."])[1];

const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !/^(with|from|after|ahead|amid|that|this|over|into|week|stock|stocks|market|markets|says|futures|shares)$/.test(w)).map((w) => w.replace(/(es|s)$/, "")));
const similar = (a, b) => { let n = 0; a.forEach((w) => b.has(w) && n++); return n / Math.max(1, Math.min(a.size, b.size)); };

const CACHE = pathTop.join(pathTop.dirname(f2p(import.meta.url)), "cache", "summaries.json");
let sumCache = null;
const loadCache = () => { if (sumCache) return sumCache; try { sumCache = JSON.parse(fsTop.readFileSync(CACHE, "utf8")); } catch { sumCache = {}; } return sumCache; };
const saveCache = () => { try { const now = Date.now(); for (const [k, v] of Object.entries(sumCache)) if (now - v.at > 4 * 864e5) delete sumCache[k]; fsTop.mkdirSync(pathTop.dirname(CACHE), { recursive: true }); fsTop.writeFileSync(CACHE, JSON.stringify(sumCache)); } catch {} };

// curl (built into macOS) copes with the very large headers some news sites send
const page = (url) => new Promise((res) => execFile("curl", ["-sL", "--max-time", "10", "-A", UA, url], { maxBuffer: 8e6, encoding: "utf8" }, (e, out) => res(e ? "" : out)));
const BOILER = /not a broker|pays us|affiliate|sign up|subscribe|newsletter|cookie|all rights reserved|click here|download the app|\bad\b feedback|reporting by|editing by|copyright/i;
const unesc = (s) => decode(s).replace(/[​-‏⁠﻿]/g, "");
async function summaryOf(link) {
  const c = loadCache();
  if (c[link]) return c[link].text;
  const h = await page(link);
  let text = "";
  if (h) {
    const body = h.slice(Math.max(0, h.indexOf("</head>")));
    const ps = [...body.matchAll(/<p(?:\s[^>]*)?>((?:(?!<p[\s>])[\s\S]){60,1500}?)<\/p>/g)].map((m) => unesc(m[1])).filter((p) => p.length > 60 && !BOILER.test(p) && !/[{};]{2}/.test(p));
    for (const p of ps) { if ((text + " " + p).length > 480 && text) break; text = (text + " " + p).trim(); if (text.length > 260) break; }
    if (!text) text = unesc((h.match(/<meta[^>]+(?:property|name)="(?:og:description|description)"[^>]*content="([^"]*)"/i) || [])[1] || "");
    text = text.replace(/^[A-Z][a-z]{2} \d{1,2} \((Reuters|AP)\) -\s*/, "");
    if (text.length > 520) text = text.slice(0, 500).replace(/\s+\S*$/, "") + "…";
    else if (text && !/[.!?…"”')]$/.test(text)) text = text.replace(/\s+\S*$/, "") + "…";
  }
  c[link] = { text, at: Date.now() };
  return text;
}

export async function buildTop(items, { n = 20 } = {}) {
  const now = Date.now();
  const scored = items.filter((x) => now - x.time < 48 * 36e5 && !NOT_NEWS.test(x.title))
    .map((x) => ({ x, sc: (WEIGHT[x.cat] || 3) + (x.heads ? 2 : 0) + (x.trusted ? 1.5 : 0) + Math.min(3, (x.title.match(BOOST) || []).length) - (now - x.time) / (8 * 36e5) }))
    .sort((a, b) => b.sc - a.sc);
  const picked = [];
  for (const s of scored) {
    const w = words(s.x.title);
    const dup = picked.find((p) => similar(p.w, w) >= 0.5);
    if (dup) { if (dup.more.length < 2) dup.more.push({ name: s.x.publisher, url: s.x.link }); continue; }
    picked.push({ ...s, w, more: [] });
    if (picked.length >= n) break;
  }
  const out = [];
  for (let i = 0; i < picked.length; i += 5) {
    const part = await Promise.all(picked.slice(i, i + 5).map(async (p) => ({
      headline: p.x.title, summary: p.x.desc || (await summaryOf(p.x.link)), whyItMatters: whyItMatters(p.x.title), category: p.x.cat,
      importance: Math.max(1, Math.min(5, Math.round(p.sc / 2.4))), time: p.x.time, publisher: p.x.publisher,
      sources: [{ name: p.x.publisher || "Source", url: p.x.link }, ...p.more],
    })));
    out.push(...part);
  }
  saveCache();
  return out.map((t, i) => ({ ...t, rank: i + 1 }));
}
