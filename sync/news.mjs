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
  return { syncedAt: new Date().toISOString(), sources: jobs.length - failed.length, failed: failed.length, items, cats: Object.fromEntries(Object.entries(CATS).map(([k, c]) => [k, c.label])) };
}
