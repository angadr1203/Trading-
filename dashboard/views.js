/* ar15.nq — views */
(function () {
  "use strict";
  const A = window.App;
  const { $, $$, esc, iso, parseISO, addDays, MONTHS, DOW, ICONS, money, moneyTxt, cls, pct, fmtDate, RES_LABEL, RES_CHIP } = A;
  const S = () => A.S;
  const NOTION_DB = () => A.RAW.journalDatabaseUrl || "https://www.notion.so/ec3a980d0aa5406d8f66df5350a81e31";

  // ================================================================ shared helpers
  const BOOK_QUOTES = [
    { q: "Anything can happen.", a: "Mark Douglas, Trading in the Zone" },
    { q: "You don't need to know what is going to happen next in order to make money.", a: "Mark Douglas, Trading in the Zone" },
    { q: "Every moment in the market is unique.", a: "Mark Douglas, Trading in the Zone" },
    { q: "An edge is nothing more than an indication of a higher probability of one thing happening over another.", a: "Mark Douglas, Trading in the Zone" },
    { q: "It never was my thinking that made the big money for me. It always was my sitting.", a: "Reminiscences of a Stock Operator" },
  ];
  const QT_RE = /\bQT\b|quarterly theory/i;
  const noQT = (t) => String(t || "").replace(/,\s*[^,().]*(?:\bQT\b|quarterly theory)[^,().]*/gi, "").split(/(?<=[.!?])\s+/).filter((x) => !QT_RE.test(x)).join(" ").trim();
  const strip = (h) => String(h || "").replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const practicePages = () => (A.RAW.notes || []).filter((n) => n.section === "practice" && !/^LIT Practice$/i.test(n.title));
  const dayIndex = () => Math.floor(Date.now() / 864e5);

  function sections(page) { // split a Notion page into {heading: blocks[]}
    const out = []; let cur = { title: "", blocks: [] };
    for (const b of page?.blocks || []) {
      if (/^h[123]$/.test(b.t)) { if (cur.title || cur.blocks.length) out.push(cur); cur = { title: A.textOf([b]).join(""), blocks: b.children ? [...b.children] : [] }; }
      else cur.blocks.push(b);
    }
    if (cur.title || cur.blocks.length) out.push(cur);
    return out;
  }
  const findSection = (page, re) => sections(page).find((s) => re.test(s.title));
  const rulesPage = () => (A.RAW.rules || [])[0];
  const checklistPage = () => (A.RAW.checklist || [])[0];
  function listItems(blocks) {
    const out = [];
    const walk = (bs) => bs.forEach((b) => { if (["bul", "num", "todo", "p", "callout"].includes(b.t) && b.html) { const t = noQT(strip(b.html)); if (t) out.push(t); } if (b.children) walk(b.children); });
    walk(blocks || []);
    return out;
  }
  function notionQuotes() {
    const out = [];
    const walk = (bs) => bs.forEach((b) => { if (b.t === "quote") { const raw = A.textOf([b]).join(" ").trim(); const m = raw.match(/^["“](.+?)["”]\s*(?:[—-]\s*(.+))?$/); out.push(m ? { q: m[1], a: m[2] || "You" } : { q: raw.replace(/^["“]|["”]$/g, ""), a: "You" }); } if (b.children) walk(b.children); });
    (A.RAW.rules || []).forEach((p) => walk(p.blocks || []));
    return out;
  }
  const DEFAULT_TIMES = [["Asia 6pm 4H candle", "18:00"], ["Asia true open", "20:00"], ["London / 2am 4H", "02:00"], ["8:30 news", "08:30"], ["NY open", "09:30"], ["Macro", "09:50"], ["10am 4H PO3 candle", "10:00"], ["Macro", "10:50"], ["2pm 4H PO3 candle", "14:00"], ["3:55 5m candle", "15:55"]].map(([l, t]) => `${l} @ ${t}`);
  function seedContent() {
    const cp = checklistPage(), rp = rulesPage();
    const checklist = [];
    const walk = (bs) => bs.forEach((b) => { if (b.t === "todo") { const t = noQT(strip(b.html)); if (t) checklist.push(t); } if (b.children) walk(b.children); });
    walk(cp?.blocks || []);
    const playbook = sections(cp).filter((x) => x.title && !/checklist/i.test(x.title) && !QT_RE.test(x.title)).map((x) => ({ title: x.title, items: listItems(x.blocks) })).filter((x) => x.items.length);
    const rs = findSection(rp, /hard rules|rules/i);
    const mindset = sections(rp).filter((x) => x.title && x !== rs && !/quotes/i.test(x.title)).map((x) => ({ title: x.title, items: listItems(x.blocks.filter((b) => b.t !== "quote")) })).filter((x) => x.items.length);
    const quotes = notionQuotes().concat((S().extraQuotes || []).map((q) => ({ q, a: "You" }))).concat(BOOK_QUOTES).filter((q) => !QT_RE.test(q.q)).map((q) => (q.a ? `${q.q} — ${q.a}` : q.q));
    return {
      v: 1, updated: 0, checklist, rules: rs ? listItems(rs.blocks) : [], playbook, mindset, quotes, times: DEFAULT_TIMES, resetMinutes: 15,
      po3: ["9:30 manipulates; 10am delivers.", "Closure above / below the 10am open sets direction.", "Wait for the manipulation leg to finish, then enter from the OB / RB / chain that induced liquidity."],
    };
  }
  let CONTENT = null;
  function content() {
    if (CONTENT) return CONTENT;
    const best = [window.TJ_CONTENT, A.store.get("content", null)].filter((x) => x && x.v).sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
    return (CONTENT = Object.assign(seedContent(), best || {}));
  }
  async function saveContent(c) {
    c.updated = Date.now(); CONTENT = c; A.store.set("content", c);
    if (!A.SERVER) return A.toast("Saved in this browser");
    try { const r = await fetch("/api/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) }); if (!r.ok) throw new Error(); A.toast("Saved"); }
    catch { A.toast("Saved in this browser (restart the dashboard server to save to disk)"); }
  }
  const parseQ = (x) => { const i = x.lastIndexOf(" — "); return i > 0 ? { q: x.slice(0, i).trim(), a: x.slice(i + 3).trim() } : { q: x.trim(), a: "" }; };
  const quotes = () => { const q = content().quotes.map(parseQ).filter((x) => x.q); return q.length ? q : BOOK_QUOTES; };
  function quoteOfDay() { const q = quotes(); return q[dayIndex() % q.length]; }
  const checklistItems = () => content().checklist;
  const hardRules = () => content().rules;
  const parseTime = (x) => { const m = String(x).match(/^(.*?)\s*@\s*(\d{1,2}):(\d{2})\s*$/); return m ? { k: m[1], h: +m[2], m: +m[3] } : null; };

  // ---------------------------------------------------------------- inline editor
  const EDIT = { playbook: false, mindset: false };
  const edItem = (t) => `<div class="ed-item"><div class="ed-t" contenteditable="plaintext-only" spellcheck="true">${esc(t)}</div><button class="ed-b" data-up title="Move up">↑</button><button class="ed-b" data-down title="Move down">↓</button><button class="ed-b del" data-del title="Delete">✕</button></div>`;
  const edList = (key, items, hint = "") => `<div class="ed-list" data-list="${key}">${(items.length ? items : [""]).map(edItem).join("")}</div><button class="btn sm ghost ed-add" data-add="${key}">${ICONS.plus}Add line</button>${hint ? `<div class="mut" style="font-size:12px;margin-top:6px">${esc(hint)}</div>` : ""}`;
  const edSec = (x) => `<div class="card ed-sec"><div class="between" style="margin-bottom:10px"><h3 class="ed-st" contenteditable="plaintext-only" style="margin:0;flex:1">${esc(x.title)}</h3><span class="row" style="gap:2px"><button class="ed-b" data-sup title="Move up">↑</button><button class="ed-b" data-sdown title="Move down">↓</button><button class="ed-b del" data-sdel title="Delete section">✕</button></span></div>${edList("_", x.items)}</div>`;
  const edSections = (key, secs) => `<div class="ed-secs" data-secs="${key}">${secs.map(edSec).join("")}</div><button class="btn sm" data-addsec="${key}">${ICONS.plus}Add section</button>`;
  const readList = (el) => [...el.querySelectorAll(":scope > .ed-item > .ed-t")].map((t) => t.innerText.replace(/\s+/g, " ").trim()).filter(Boolean);
  function collect(root, c) {
    $$("[data-list]", root).forEach((el) => { if (el.dataset.list !== "_") c[el.dataset.list] = readList(el); });
    $$("[data-secs]", root).forEach((el) => { c[el.dataset.secs] = $$(":scope > .ed-sec", el).map((x) => ({ title: $(".ed-st", x).innerText.trim() || "Untitled", items: readList($("[data-list]", x)) })); });
    return c;
  }
  function wireEditor(root) {
    root.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const item = b.closest(".ed-item"), sec = b.closest(".ed-sec");
      if (b.hasAttribute("data-del")) item.remove();
      else if (b.hasAttribute("data-up") && item.previousElementSibling) item.parentNode.insertBefore(item, item.previousElementSibling);
      else if (b.hasAttribute("data-down") && item.nextElementSibling) item.parentNode.insertBefore(item.nextElementSibling, item);
      else if (b.dataset.add) { const list = b.previousElementSibling; list.insertAdjacentHTML("beforeend", edItem("")); list.lastElementChild.querySelector(".ed-t").focus(); }
      else if (b.hasAttribute("data-sdel")) { if (confirm("Delete this whole section?")) sec.remove(); }
      else if (b.hasAttribute("data-sup") && sec.previousElementSibling) sec.parentNode.insertBefore(sec, sec.previousElementSibling);
      else if (b.hasAttribute("data-sdown") && sec.nextElementSibling) sec.parentNode.insertBefore(sec.nextElementSibling, sec);
      else if (b.dataset.addsec) { const w = $(`[data-secs="${b.dataset.addsec}"]`, root); w.insertAdjacentHTML("beforeend", edSec({ title: "New section", items: [""] })); const h = w.lastElementChild.querySelector(".ed-st"); h.focus(); document.getSelection().selectAllChildren(h); }
    });
    root.addEventListener("keydown", (e) => {
      const t = e.target;
      if (e.key === "Enter" && t.classList?.contains("ed-t")) { e.preventDefault(); const it = t.closest(".ed-item"); it.insertAdjacentHTML("afterend", edItem("")); it.nextElementSibling.querySelector(".ed-t").focus(); }
      if (e.key === "Enter" && t.classList?.contains("ed-st")) e.preventDefault();
      if (e.key === "Backspace" && t.classList?.contains("ed-t") && !t.innerText.trim()) { const it = t.closest(".ed-item"), prev = it.previousElementSibling; if (prev) { e.preventDefault(); it.remove(); const pt = prev.querySelector(".ed-t"); pt.focus(); document.getSelection().selectAllChildren(pt); document.getSelection().collapseToEnd(); } }
    });
  }
  const editBar = (key) => (EDIT[key]
    ? `<button class="btn sm ghost" id="edReset">Reset to Notion</button><button class="btn sm ghost" id="edCancel">Cancel</button><button class="btn sm primary" id="edSave">Save</button>`
    : `<button class="btn sm" id="edOn">✎ Edit</button>`);
  function wireEditBar(main, key, keys, before) {
    const on = $("#edOn", main); if (on) on.onclick = () => { EDIT[key] = true; A.route(); };
    if (!EDIT[key]) return;
    wireEditor(main);
    $("#edCancel", main).onclick = () => { EDIT[key] = false; A.route(); };
    $("#edReset", main).onclick = async () => { if (!confirm("Replace this page with the version from Notion? Your edits here will be lost.")) return; const seed = seedContent(), c = { ...content() }; keys.forEach((k) => (c[k] = seed[k])); EDIT[key] = false; await saveContent(c); A.route(); };
    $("#edSave", main).onclick = async () => { const c = collect(main, { ...content() }); if (before) before(c); EDIT[key] = false; await saveContent(c); A.route(); };
  }

  // ---------------------------------------------------------------- automatic rule check (no API key needed)
  const FLAGS = [
    { k: "Oversized / full port", re: /full[\s-]?port|1[0-9] micros|over[\s-]?risk|oversiz|risk(?:ed|ing)? (?:a lot|too much)|size(?:d)? up|sizing up/i },
    { k: "FOMO", re: /\bfomo\b|chas(?:e|ed|ing)\b/i },
    { k: "Revenge / tilt", re: /revenge|tilt|rage|shaking|so mad|pissed|angry/i },
    { k: "Impatience / outside time", re: /did ?n[o'’]?t wait|not waiting|rushed|no patience|zero patience|impatien|before 10|time does not align|didn'?t align/i },
    { k: "Removed limit / cut winner", re: /(?:got rid of|removed|cancel+ed|pulled) (?:my )?limit|cut (?:my )?(?:winner|trade) early/i },
    { k: "Moved stop", re: /moved (?:my )?stop/i },
    { k: "Against bias / no confirmation", re: /against (?:my )?bias|wrong about (?:the )?(?:daily profile|bias)|bias (?:was|is) (?:wrong|invalidated)|no confirmation/i },
    { k: "Overtraded", re: /third trade|3rd trade|another trade|re-?enter(?:ed)?|second stab|last and final trade|overtrad/i },
    { k: "Rules broken", re: /broke (?:all )?(?:my )?rules|breaking (?:all )?(?:my )?rules|blew (?:my )?(?:funded )?account|account blown/i },
  ];
  const GOOD = [
    { k: "Patience", re: /patien(?:t|ce)|waited|stay(?:ed)? patient/i },
    { k: "Followed plan / rules", re: /followed (?:my )?(?:rules|plan|system)|according to (?:my )?plan|by the rules/i },
    { k: "Time aligned", re: /time align|macro/i },
    { k: "A+ setup", re: /\bA\+|perfect setup|every confirmation/i },
    { k: "Risk controlled", re: /low risk|small risk|risking \$?\d{2,3}\b|1 micro|sized? down/i },
    { k: "No trade discipline", re: /no trade|not (?:going to )?force/i },
  ];
  function snippet(text, re) { const m = text.match(re); if (!m) return ""; const i = m.index; return "…" + text.slice(Math.max(0, i - 70), i + m[0].length + 70).replace(/\s+/g, " ").trim() + "…"; }
  function autoReview(e) {
    const t = e.text || "";
    const flags = FLAGS.map((f) => ({ ...f, hit: f.re.test(t), ev: snippet(t, f.re) })).filter((f) => f.hit);
    (e.mistakes || []).forEach((m) => { if (!flags.find((f) => f.k.toLowerCase().includes(m.toLowerCase().split(" ")[0]))) flags.push({ k: m, ev: "Tagged in Notion" }); });
    const good = GOOD.map((g) => ({ ...g, hit: g.re.test(t), ev: snippet(t, g.re) })).filter((g) => g.hit);
    let score = 72 - flags.length * 14 + good.length * 6;
    if (e.res === "blown") score -= 30;
    if (e.rulesFollowed === true) score += 10;
    if (typeof e.r === "number") score += Math.max(-10, Math.min(10, e.r * 3));
    if (!t.trim()) score = null;
    score = score == null ? null : Math.max(0, Math.min(100, Math.round(score)));
    const grade = score == null ? "—" : score >= 90 ? "A+" : score >= 80 ? "A" : score >= 65 ? "B" : score >= 50 ? "C" : "F";
    return { score, grade, flags, good, source: "auto" };
  }
  function reviewFor(e) {
    const r = A.REV.reviews?.[e.id];
    if (r) return { ...r.review, source: "claude", model: r.model };
    if (e.notionReview) return { source: "notion", summary: e.notionReview };
    return autoReview(e);
  }
  const gradeCls = (g) => (g === "A+" ? "Ap" : ["A", "B", "C", "F"].includes(g) ? g : "N");

  function reviewHTML(e, { full = true } = {}) {
    const r = reviewFor(e);
    if (r.source === "claude") {
      const li = (a) => (a?.length ? `<ul class="rv-list">${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<span class="mut">—</span>`);
      return `<div class="row" style="align-items:flex-start;gap:18px"><div class="grade ${gradeCls(r.grade)}">${esc(r.grade)}</div><div style="flex:1">
        <div class="kicker">Coach review · ${esc(r.score)}/100</div><h3 style="margin:4px 0 6px;font-size:20px">${esc(r.headline)}</h3><p class="mut" style="margin:0">${esc(r.summary)}</p></div></div>
        ${full ? `<div class="grid g2 mt">
          <div><div class="kicker">Rules followed</div>${li(r.rulesFollowed)}</div><div><div class="kicker">Rules broken</div>${li(r.rulesBroken)}</div>
          <div><div class="kicker">Analysis</div><p>${esc(r.analysis)}</p></div><div><div class="kicker">Execution</div><p>${esc(r.execution)}</p></div>
          <div><div class="kicker">Psychology</div><p>${esc(r.psychology)}</p></div><div><div class="kicker">LIT x AMD application</div><p>${esc(r.lit)}</p></div>
          <div><div class="kicker">Went well</div>${li(r.wentWell)}</div><div><div class="kicker">Improve</div>${li(r.improve)}</div></div>
          <div class="card glow mt" style="padding:16px"><div class="kicker">Tomorrow's focus</div><div style="font:600 18px var(--font-display);margin-top:6px">${esc(r.tomorrowFocus)}</div></div>` : ""}`;
    }
    if (r.source === "notion") return `<div class="kicker">Review (from Notion)</div><p style="white-space:pre-wrap">${esc(r.summary)}</p>`;
    if (r.score == null) return `<p class="mut">Nothing written for this day yet. Journal in Notion and sync; the review appears here automatically.</p>`;
    return `<div class="row" style="align-items:flex-start;gap:18px"><div class="grade ${gradeCls(r.grade)}">${esc(r.grade)}</div><div style="flex:1">
      <div class="kicker">Auto rule-check · ${r.score}/100</div>
      <p class="mut" style="margin:6px 0 0">Keyword scan of your journal against your rules. Add an Anthropic key to the sync for the full coach review of text and charts.</p></div></div>
      <div class="grid g2 mt"><div><div class="kicker">Red flags (${r.flags.length})</div>${r.flags.length ? r.flags.map((f) => `<div style="margin:8px 0"><span class="chip loss">${esc(f.k)}</span>${full && f.ev ? `<div class="mut" style="font-size:13px;margin-top:4px">${esc(f.ev)}</div>` : ""}</div>`).join("") : `<p class="win">None detected</p>`}</div>
      <div><div class="kicker">Strengths (${r.good.length})</div>${r.good.length ? r.good.map((g) => `<div style="margin:8px 0"><span class="chip win">${esc(g.k)}</span>${full && g.ev ? `<div class="mut" style="font-size:13px;margin-top:4px">${esc(g.ev)}</div>` : ""}</div>`).join("") : `<p class="mut">None detected</p>`}</div></div>`;
  }

  function propChips(e) {
    const c = [];
    const add = (label, v, k = "") => { if (v == null || v === "" || (Array.isArray(v) && !v.length)) return; (Array.isArray(v) ? v : [v]).forEach((x) => c.push(`<span class="chip ${k}" title="${esc(label)}">${esc(x)}</span>`)); };
    add("Result", RES_LABEL[e.res], RES_CHIP[e.res]); add("Model", e.m, "acc"); add("9:30", e.open); add("R", e.rr); add("Session", e.session, "info");
    add("Daily profile", e.profile); add("Bias", e.bias); add("POI", e.poi, "acc"); add("Entry", e.entry); add("Key levels", e.levels); add("Account", e.account); add("Grade", e.grade && "Grade " + e.grade, "acc"); add("Emotion", e.emotion); add("Mistakes", e.mistakes, "loss");
    return `<div class="chips">${c.join("")}</div>`;
  }

  function openDay(date) {
    const list = A.byDate()[date] || [];
    if (!list.length) return;
    const e = list[0];
    const others = list.slice(1);
    A.openDrawer(`<header><div style="flex:1"><div class="kicker">${esc(fmtDate(date, { weekday: "long", month: "long", day: "numeric", year: "numeric" }))}</div>
      <h2 class="num ${e.pnl != null ? cls(e.pnl) : ""}" style="margin:6px 0 10px">${e.pnl != null ? money(e.pnl) : esc(e.title)}</h2>${propChips(e)}</div>
      <a class="btn sm" href="${esc(e.url)}" target="_blank" rel="noopener">${ICONS.ext}Notion</a><a class="btn sm" href="#review/${esc(date)}" data-close>Review</a><button class="x" data-close aria-label="Close">${ICONS.x}</button></header>
      <div class="body">
        ${e.model ? `<div class="card" style="padding:14px 16px;margin-bottom:16px"><div class="kicker">Model</div><div style="margin-top:4px">${esc(e.model)}</div>${e.lesson ? `<div class="kicker mt" style="margin-top:12px">Lesson</div><div>${esc(e.lesson)}</div>` : ""}</div>` : ""}
        <details class="card" style="padding:16px;margin-bottom:18px" ${A.REV.reviews?.[e.id] ? "open" : ""}><summary style="cursor:pointer;font-weight:600">Daily review</summary><div style="margin-top:14px">${reviewHTML(e)}</div></details>
        ${e.outcome?.length ? `<div class="kicker">Daily outcome</div><div class="nc">${e.outcome.map((s) => `<img src="${esc(s)}" data-lb loading="lazy">`).join("")}</div>` : ""}
        <div class="nc">${A.renderBlocks(e.blocks, { open: true })}</div>
        ${others.map((o) => `<hr><h3>${esc(o.title)}</h3><div class="nc">${A.renderBlocks(o.blocks, { open: true })}</div>`).join("")}
      </div>`);
  }
  A.openDay = openDay;

  // ---------------------------------------------------------------- session clock (ET)
  function sessionEvents(etDate) {
    const ev = [
      { m: 18 * 60 - 1440, k: "Asia 6pm 4H candle", c: "var(--warn)" }, { m: 20 * 60 - 1440, k: "Asia true open (8pm)", c: "var(--warn)" },
      { m: 22 * 60 - 1440, k: "10pm 4H candle", c: "var(--dim)" }, { m: 0, k: "Midnight open", c: "var(--dim)" }, { m: 120, k: "London / 2am 4H", c: "var(--info)" },
      { m: 360, k: "6am 4H candle", c: "var(--dim)" }, { m: 8 * 60 + 30, k: "8:30 news window", c: "var(--loss)" }, { m: 9 * 60 + 30, k: "NY open 9:30", c: "var(--acc)" },
      { m: 9 * 60 + 50, k: "Macro 9:50–10:10", c: "var(--acc2)" }, { m: 600, k: "10am 4H PO3 candle", c: "var(--acc)" }, { m: 10 * 60 + 50, k: "Macro 10:50–11:10", c: "var(--acc2)" },
      { m: 13 * 60 + 50, k: "Macro 1:50–2:10", c: "var(--acc2)" }, { m: 840, k: "2pm 4H PO3 candle", c: "var(--acc)" }, { m: 15 * 60 + 55, k: "3:55 5m candle", c: "var(--info)" }, { m: 960, k: "RTH close", c: "var(--dim)" },
    ];
    for (const n of newsFor(etDate)) { const t = etTimeOf(n.date); if (t != null) ev.push({ m: t, k: `${n.impact === "High" ? "🔴" : "🟠"} ${n.title}`, c: n.impact === "High" ? "#e5484d" : "#f5a524", news: true }); }
    return ev.sort((a, b) => a.m - b.m);
  }
  function etTimeOf(isoStr) { const p = A.tzParts(new Date(isoStr), "America/New_York"); return p.h * 60 + p.mi; }
  function newsFor(etDate) {
    const s = S();
    return (A.CAL.events || []).filter((e) => e.date && A.tzParts(new Date(e.date), "America/New_York").date === etDate && (s.currencies || ["USD"]).includes(e.country) && (s.impacts || ["High", "Medium"]).includes(e.impact));
  }
  function timelineHTML() {
    const et = A.etNow(); const nowM = et.h * 60 + et.mi; const start = -360, end = 1020; // 6pm prev -> 5pm
    const pos = (m) => ((m - start) / (end - start)) * 100;
    const segs = [[-360, 0, "var(--warn)", "Asia"], [120, 300, "var(--info)", "London"], [570, 720, "var(--acc)", "NY AM"], [600, 840, "var(--acc2)", ""], [810, 960, "color-mix(in srgb, var(--acc) 55%, transparent)", "NY PM"]];
    const ev = sessionEvents(et.date);
    const lab = [[-360, "6pm"], [-120, "10pm"], [120, "2am"], [360, "6am"], [570, "9:30"], [840, "2pm"], [960, "4pm"]];
    const nm = nowM >= 1080 ? nowM - 1440 : nowM;
    return `<div class="timeline">
      ${segs.map(([a, b, c, l]) => (l ? `<span class="lab" style="left:${pos((a + b) / 2)}%">${l}</span>` : "")).join("")}
      <div class="track">${segs.map(([a, b, c]) => `<div class="seg" style="left:${pos(a)}%;width:${pos(b) - pos(a)}%;background:${c}"></div>`).join("")}</div>
      ${ev.filter((e) => e.news).map((e) => `<div class="ev" style="left:${pos(e.m)}%;background:${e.c}" data-tip="${esc(e.k)}"></div>`).join("")}
      ${lab.map(([m, t]) => `<span class="tick" style="left:${pos(m)}%">${t}</span>`).join("")}
      ${nm >= start && nm <= end ? `<div class="now" style="left:${pos(nm)}%" data-tip="Now ${et.h}:${String(et.mi).padStart(2, "0")} ET"></div>` : ""}</div>`;
  }
  function nextEvent() {
    const et = A.etNow(); const nowM = et.h * 60 + et.mi + et.s / 60;
    const ev = sessionEvents(et.date).filter((e) => e.m >= 0).concat(sessionEvents(et.date).filter((e) => e.m < 0).map((e) => ({ ...e, m: e.m + 1440 })));
    const nx = ev.filter((e) => e.m > nowM).sort((a, b) => a.m - b.m)[0];
    if (!nx) return null;
    const mins = nx.m - nowM;
    const at = new Date(Date.now() + mins * 60000);
    return { ...nx, mins, at };
  }
  const cd = (mins) => { const s = Math.max(0, Math.round(mins * 60)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };

  // ================================================================ TODAY
  A.VIEWS.home = (main) => {
    const s = A.stats(), now = new Date(), h = now.getHours();
    const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
    const q = quoteOfDay();
    const todayISO = iso(now);
    const todays = A.byDate()[todayISO]?.[0];
    const etd = A.etNow().date;
    const news = newsFor(etd);
    const recent = A.J.filter((e) => e.traded).slice(-30);
    const last = [...A.J].reverse().find((e) => e.text.trim() && !/template|weekly view/i.test(e.title)) || [...A.J].reverse().find((e) => e.text.trim());
    const weekStart = addDays(now, -((now.getDay() + 6) % 7));
    const wk = [0, 1, 2, 3, 4].map((i) => { const d = iso(addDays(weekStart, i)); return { d, e: A.byDate()[d]?.[0] }; });
    const wkNet = wk.reduce((a, x) => a + (x.e?.traded ? x.e.pnl || 0 : 0), 0);
    const ck = A.store.get("check." + todayISO, {}), items = checklistItems(), done = items.filter((_, i) => ck[i]).length;
    const brief = A.REV.briefs?.[etd]?.text;
    const practice = practicePages();
    const streak = (() => { let st = 0; for (const e of [...A.J].reverse()) { if (!e.traded) continue; if (e.res === "win") st++; else break; } return st; })();
    const daysSinceBlown = (() => { const b = [...A.J].reverse().find((e) => e.res === "blown"); return b ? Math.floor((Date.now() - b.d) / 864e5) : null; })();

    main.innerHTML = A.topbar(`${greet}${S().name ? ", " + esc(S().name) : ""}.`, esc(now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })) + (now.getDay() % 6 === 0 ? " · Market weekend: study, backtest, rest." : "")) +
      `<div class="grid g3">
        <div class="card hero glow span2" data-w="hero"><div class="kicker">Quote of the day</div>
          <div class="greet" style="margin-top:10px">Trade the <em>plan</em>, not the P&L.</div>
          <div class="quote">${esc(q.q)}</div><div class="src">— ${esc(q.a)}</div>
          <div class="row" style="margin-top:22px"><a class="btn primary" href="#playbook">${ICONS.playbook}Pre-market checklist <span class="num" style="opacity:.8">${done}/${items.length}</span></a>
          <a class="btn" href="${esc(todays ? todays.url : NOTION_DB())}" target="_blank" rel="noopener">${ICONS.ext}${todays ? "Today's Notion page" : "Open journal in Notion"}</a>
          <a class="btn ghost" href="#mindset">${ICONS.mindset}Rules</a></div></div>
        <div class="card" data-w="next"><h3>Next up <span class="r">ET</span></h3><div id="nextUp"></div>
          <div class="kicker" style="margin-top:18px">Today's news (${news.length})</div>
          <div style="margin-top:8px">${news.length ? news.slice(0, 5).map((n) => `<div class="between" style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="row" style="gap:8px"><span class="folder ${esc(n.impact)}"></span>${esc(n.title)}</span><span class="mut num">${esc(A.fmtTime(new Date(n.date), "America/New_York"))}</span></div>`).join("") : `<div class="mut" style="font-size:14px">${A.CAL.events?.length ? "No red/orange folder news today." : "Sync to load ForexFactory news."} <a href="#news">Calendar →</a></div>`}</div></div>
        ${S().showTimeline ? `<div class="card spanall" data-w="timeline"><h3>Session map <span class="r">6pm → 5pm ET · local ${esc(S().localTz)}</span></h3>${timelineHTML()}</div>` : ""}
      </div>
      <div class="grid g6 mt" data-w="kpis">
        ${tile("Net P&L", money(s.net, { dec: 0 }), `${s.days} trading days`, A.sparkline(s.curve.map((c) => c.v), s.net >= 0 ? "var(--win)" : "var(--loss)"), cls(s.net))}
        ${tile("Win rate", pct(s.winRate), `${s.wins}W · ${s.losses}L · ${s.be} BE`)}
        ${tile("Profit factor", isFinite(s.pf) ? s.pf.toFixed(2) : "∞", "gross win / gross loss")}
        ${tile("Expectancy", money(s.exp, { dec: 0 }), "per trading day", "", cls(s.exp))}
        ${tile("Avg win / loss", `<span style="font-size:.66em"><span class="win">${money(s.avgW, { dec: 0 })}</span><span class="dim"> / </span><span class="loss">${money(s.avgL, { dec: 0 })}</span></span>`, s.avgL ? `ratio ${(s.avgW / Math.abs(s.avgL)).toFixed(2)}` : "")}
        ${tile("Streak", `${s.streak}${s.streakType === "w" ? "W" : s.streakType === "l" ? "L" : ""}`, `best ${s.bestW}W · worst ${s.worstL}L`, "", s.streakType === "w" ? "win" : s.streakType === "l" ? "loss" : "")}
      </div>
      <div class="grid g3 mt">
        <div class="card span2" data-w="equity"><h3>Equity curve <span class="r">all time · max DD ${moneyTxt(Math.round(s.mdd))}</span></h3>${A.areaChart(s.curve, { h: 380 })}</div>
        <div class="card" data-w="week"><h3>This week <span class="r num ${cls(wkNet)}">${money(wkNet)}</span></h3>
          ${wk.map((x) => `<div class="between" style="padding:9px 0;border-bottom:1px solid var(--line);cursor:${x.e ? "pointer" : "default"}" ${x.e ? `data-day="${x.d}"` : ""}><span>${esc(fmtDate(x.d))}</span><span class="num ${x.e?.pnl != null ? cls(x.e.pnl) : "dim"}">${x.e ? (x.e.pnl != null ? money(x.e.pnl) : esc(RES_LABEL[x.e.res])) : "—"}</span></div>`).join("")}
          <div class="row" style="margin-top:16px;gap:16px">${A.ring(items.length ? done / items.length : 0, { size: 92, label: `${done}/${items.length}`, sub: "checklist", color: done === items.length && items.length ? "var(--win)" : "var(--acc)" })}
          <div><div class="kicker">Discipline</div><div style="margin-top:4px">${daysSinceBlown != null ? `<b class="num">${daysSinceBlown}</b> days since last blown account` : "No blown accounts logged"}</div><div class="mut" style="font-size:13px">${streak ? `${streak} green days in a row` : "Next green day starts the streak"}</div></div></div></div>
      </div>
      <div class="grid g3 mt">
        <div class="card" data-w="brief"><h3>Coming into the market <span class="r"><a href="#news/headlines">Headlines →</a></span></h3>${brief ? `<p style="white-space:pre-wrap;margin:0">${esc(brief)}</p>` : autoBrief(news)}<div class="kicker" style="margin-top:16px">Heads up</div><div id="homeHl" style="margin-top:6px">${homeHeadlines(A.NEWS)}</div></div>
        <div class="card" data-w="last">${last ? `<h3>Last journal entry <span class="r">${esc(fmtDate(last.date))}</span></h3>
          ${last.images[0] ? `<img src="${esc(last.images[0])}" style="width:100%;height:150px;object-fit:cover;border-radius:12px;border:1px solid var(--line);cursor:pointer" data-day="${last.date}">` : ""}
          <div class="between" style="margin-top:10px"><b class="num ${last.pnl != null ? cls(last.pnl) : ""}">${last.pnl != null ? money(last.pnl) : esc(last.title)}</b><span class="chip ${RES_CHIP[last.res]}">${esc(RES_LABEL[last.res])}</span></div>
          <p class="mut" style="font-size:14px;margin:8px 0 0;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">${esc(last.text.slice(0, 500))}</p>
          <div class="row" style="margin-top:12px"><button class="btn sm" data-day="${last.date}">Open day</button><a class="btn sm ghost" href="#review/${last.date}">Review</a></div>` : `<h3>Last journal entry</h3><div class="empty">Nothing yet</div>`}</div>
        <div class="card" data-w="lit"><h3>LIT practice <span class="r"><a href="#lit">LIT Lab →</a></span></h3>
          <div class="row" style="gap:18px">${A.ring(Math.min(1, practice.length / 30), { size: 92, label: String(practice.length), sub: "pages", color: "var(--acc2)" })}
          <div><div>Goal: one LIT practice page every trading day.</div><div class="mut" style="font-size:13px;margin-top:4px">${practice.length ? "Latest: " + esc(practice.sort((a, b) => (a.edited < b.edited ? 1 : -1))[0].title) : "Start today's page in Notion → Trading Notes → LIT Practice."}</div></div></div>
          <div class="kicker" style="margin-top:16px">Last 30 trading days</div>
          <div class="row" style="gap:4px;margin-top:8px">${recent.map((e) => `<i data-tip="${esc(fmtDate(e.date))}: ${esc(moneyTxt(e.pnl))}" style="width:14px;height:14px;border-radius:4px;background:${e.res === "win" ? "var(--win)" : e.res === "be" ? "var(--be)" : "var(--loss)"};opacity:.85"></i>`).join("")}</div></div>
      </div>`;
    A.wireTopbar(main);
    $$("[data-day]", main).forEach((el) => el.addEventListener("click", () => openDay(el.dataset.day)));
    loadNews(false).then((d) => { const el = $("#homeHl", main); if (el && d && d !== A.NEWS) el.innerHTML = homeHeadlines(d); });
    const nu = $("#nextUp", main);
    const tick = () => { if (!document.body.contains(nu)) return clearInterval(iv); const n = nextEvent(); nu.innerHTML = n ? `<div class="next"><span class="cd num">${cd(n.mins)}</span><span class="mut">until</span></div><div style="font:600 18px var(--font-display);margin-top:4px">${esc(n.k)}</div><div class="mut" style="font-size:13px">${esc(A.fmtTime(n.at, "America/New_York"))} ET · ${esc(A.fmtTime(n.at, S().localTz))} local</div>` : ""; };
    const iv = setInterval(tick, 1000); tick();
  };
  function homeHeadlines(d) {
    if (d?.top?.length) return d.top.slice(0, 5).map((it) => `<a href="#news/headlines" style="display:block;color:inherit;text-decoration:none;padding:7px 0;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14px;line-height:1.35">${it.rank}. ${esc(it.headline)}</div><div class="mut" style="font-size:12px;margin-top:2px">${esc(it.whyItMatters || "")}</div></a>`).join("");
    const items = (d?.items || []).filter((n) => n.heads && Date.now() - n.time < 18 * 36e5).slice(0, 4);
    if (!items.length) return `<div class="mut" style="font-size:13px">${d?.items?.length ? "Nothing market-moving flagged overnight." : "Headlines appear once the dashboard runs through the launcher."}</div>`;
    return items.map((n) => `<a href="${esc(n.link)}" target="_blank" rel="noopener" style="display:block;color:inherit;text-decoration:none;padding:7px 0;border-bottom:1px solid var(--line)"><div style="font-weight:600;font-size:14px;line-height:1.35">${esc(n.title)}</div><div class="mut" style="font-size:12px;margin-top:2px">${ago(n.time)} · ${esc(n.publisher || "")}</div></a>`).join("");
  }
  function tile(l, v, s, extra = "", c = "") { return `<div class="card stat"><div class="l">${l}</div><div class="v ${c}">${v}</div><div class="s">${s}</div>${extra}</div>`; }
  function autoBrief(news) {
    const items = [];
    const high = news.filter((n) => n.impact === "High");
    if (high.length) items.push(`<li><b>Red folder:</b> ${high.map((n) => `${esc(n.title)} at ${esc(A.fmtTime(new Date(n.date), "America/New_York"))} ET`).join("; ")}. Rule: no trading through red-folder news.</li>`);
    else if (news.length) items.push(`<li>Orange folder only: ${news.map((n) => esc(n.title)).join(", ")}. Expect volatility at release; wait for the candle after.</li>`);
    else items.push(`<li>No scheduled USD red/orange news found${A.CAL.events?.length ? "" : " (sync to load the calendar)"}.</li>`);
    items.push(`<li>Mark your confluences: 3:55 5m high/low, weekly + previous week + overnight volume profiles, PWH/PWL.</li>`);
    const lastR = [...A.J].reverse().find((e) => e.text.trim());
    if (lastR) { const r = autoReview(lastR); if (r.flags.length) items.push(`<li>Last session flagged: <b>${r.flags.map((f) => esc(f.k)).join(", ")}</b>. Today's focus is the opposite.</li>`); }
    items.push(`<li>Let 9:30 manipulate. The trade is the 10am 4H PO3 after confirmation, inside a macro.</li>`);
    return `<ul class="rv-list" style="font-size:14px">${items.join("")}</ul>`;
  }

  // ================================================================ CALENDAR
  A.VIEWS.calendar = (main, rest) => {
    const all = A.J; const latest = all.at(-1)?.d || new Date();
    let [y, m] = rest[0] ? rest[0].split("-").map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1];
    const first = new Date(y, m - 1, 1);
    const prev = new Date(y, m - 2, 1), next = new Date(y, m, 1);
    const map = A.byDate();
    const monthList = all.filter((e) => e.d.getFullYear() === y && e.d.getMonth() === m - 1);
    const ms = A.stats(monthList);
    const wkEnd = S().weekends;
    const cols = wkEnd ? 7 : 5;
    const start = addDays(first, -((first.getDay() + 6) % 7)); // Monday
    const maxAbs = Math.max(1, ...monthList.map((e) => Math.abs(e.pnl || 0)));
    let cells = (wkEnd ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Mon", "Tue", "Wed", "Thu", "Fri"]).map((d) => `<div class="dow">${d}</div>`).join("") + `<div class="dow">Week</div>`;
    for (let w = 0; w < 6; w++) {
      const ws = addDays(start, w * 7);
      if (w > 3 && ws.getMonth() !== m - 1) break;
      let wsum = 0, wdays = 0;
      for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i), k = iso(d), es = map[k] || [], e = es[0];
        if (e?.traded && e.pnl != null) { wsum += e.pnl; wdays++; }
        if (!wkEnd && i > 4) continue;
        const out = d.getMonth() !== m - 1, today = k === iso(new Date());
        const c = e ? (e.res === "win" ? "win" : e.res === "loss" || e.res === "blown" ? "loss" : "") : "";
        const int = e?.pnl != null ? Math.min(1, 0.25 + Math.abs(e.pnl) / maxAbs) : 0.3;
        const dot = e ? { win: "var(--win)", loss: "var(--loss)", be: "var(--be)", none: "var(--info)", study: "var(--acc)", blown: "var(--loss)" }[e.res] : "";
        cells += `<div class="day ${out ? "out" : ""} ${today ? "today" : ""} ${e ? "has " + c : ""}" style="--int:${int}" ${e ? `data-day="${k}" tabindex="0" role="button"` : ""}>
          ${e?.images?.[0] ? `<div class="thumb" style="background-image:url('${esc(e.images[0])}')"></div>` : ""}
          <span class="d">${d.getDate()}</span>${e ? `<span class="dot" style="background:${dot}"></span>` : ""}
          ${e ? `<span class="t">${esc(e.m || (e.res === "study" || e.res === "none" ? e.title : RES_LABEL[e.res]))}</span><span class="p ${e.pnl != null ? cls(e.pnl) : "mut"}">${e.pnl != null ? money(e.pnl, { dec: 0 }) : esc(RES_LABEL[e.res])}</span>` : ""}</div>`;
      }
      cells += `<div class="wk"><small>Week ${w + 1}</small><span class="p num ${cls(wsum)}">${wdays ? money(wsum, { dec: 0 }) : "—"}</span><small>${wdays} day${wdays === 1 ? "" : "s"}</small></div>`;
    }
    main.innerHTML = A.topbar("Calendar", "Every day links to its Notion page — charts, thoughts, review.") +
      `<div class="card"><div class="cal-head">
        <a class="btn sm" href="#calendar/${prev.getFullYear()}-${prev.getMonth() + 1}">${ICONS.left}</a><h2>${MONTHS[m - 1]} ${y}</h2><a class="btn sm" href="#calendar/${next.getFullYear()}-${next.getMonth() + 1}">${ICONS.right}</a>
        <a class="btn sm ghost" href="#calendar/${latest.getFullYear()}-${latest.getMonth() + 1}">Latest</a>
        <div style="flex:1"></div>
        <span class="pill">Net <b class="num ${cls(ms.net)}">${money(ms.net)}</b></span><span class="pill">Win rate <b>${pct(ms.winRate)}</b></span>
        <span class="pill"><b class="win">${ms.wins}</b>W <b class="loss">${ms.losses}</b>L <b>${ms.be}</b>BE <b>${ms.noTrade}</b>NT</span>
        <label class="pill" style="cursor:pointer"><input type="checkbox" id="wkendT" ${wkEnd ? "checked" : ""}> Weekends</label></div>
        <div class="cal ${wkEnd ? "weekends" : ""}">${cells}</div>
        <div class="legend" style="margin-top:14px"><span><i style="background:var(--win)"></i>Win</span><span><i style="background:var(--loss)"></i>Loss</span><span><i style="background:var(--be)"></i>Breakeven</span><span><i style="background:var(--info)"></i>No trade</span><span><i style="background:var(--acc)"></i>Study / weekly view</span></div></div>
      <div class="card mt"><h3>Year at a glance <span class="r">${y}</span></h3>${yearHeat(y, map)}</div>`;
    A.wireTopbar(main);
    $("#wkendT", main).onchange = (e) => { S().weekends = e.target.checked; A.save(); A.route(); };
    $$("[data-day]", main).forEach((el) => { el.addEventListener("click", () => openDay(el.dataset.day)); el.addEventListener("keydown", (ev) => ev.key === "Enter" && openDay(el.dataset.day)); });
  };
  function yearHeat(y, map) {
    let html = `<div style="display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:12px">`;
    for (let mo = 0; mo < 12; mo++) {
      const f = new Date(y, mo, 1), days = new Date(y, mo + 1, 0).getDate(), off = (f.getDay() + 6) % 7;
      let g = `<a href="#calendar/${y}-${mo + 1}" style="text-decoration:none"><div class="kicker" style="font-size:10px;margin-bottom:6px">${MONTHS[mo].slice(0, 3)}</div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">`;
      for (let i = 0; i < off; i++) g += `<i></i>`;
      for (let d = 1; d <= days; d++) { const k = iso(new Date(y, mo, d)), e = map[k]?.[0]; const c = e ? ({ win: "var(--win)", loss: "var(--loss)", blown: "var(--loss)", be: "var(--be)", none: "var(--info)", study: "var(--acc)" })[e.res] : "var(--surface2)"; g += `<i style="aspect-ratio:1;border-radius:2px;background:${c};opacity:${e ? 0.9 : 0.5}" ${e ? `data-tip="${esc(fmtDate(k))}: ${esc(e.pnl != null ? moneyTxt(e.pnl) : RES_LABEL[e.res])}"` : ""}></i>`; }
      html += g + `</div></a>`;
    }
    return html + `</div>`;
  }

  // ================================================================ DAILY REVIEW
  A.VIEWS.review = (main, rest) => {
    const withText = A.J.filter((e) => (e.text.trim() || e.images.length) && !/template/i.test(e.title));
    if (!withText.length) { main.innerHTML = A.topbar("Daily Review") + `<div class="card empty">No journal entries with content yet. Sync Notion.</div>`; A.wireTopbar(main); return; }
    let idx = rest[0] ? withText.findIndex((e) => e.date === rest[0]) : withText.length - 1;
    if (idx < 0) idx = withText.length - 1;
    const e = withText[idx], prev = withText[idx - 1], next = withText[idx + 1];
    const hist = withText.slice(-25).map((x) => { const r = reviewFor(x); return { date: x.date, v: r.score ?? (r.grade ? { "A+": 95, A: 85, B: 70, C: 55, F: 30 }[r.grade] : 0) }; });
    const flagCount = {};
    withText.slice(-40).forEach((x) => { const r = autoReview(x); r.flags.forEach((f) => (flagCount[f.k] = (flagCount[f.k] || 0) + 1)); });
    main.innerHTML = A.topbar("Daily Review", "Your day graded against your own rules, checklist and LIT notes.",
      `${prev ? `<a class="btn sm" href="#review/${prev.date}">${ICONS.left}</a>` : ""}<input type="date" id="rvDate" value="${e.date}" style="width:auto">${next ? `<a class="btn sm" href="#review/${next.date}">${ICONS.right}</a>` : ""}`) +
      `<div class="grid g3">
        <div class="card span2 glow"><div class="between" style="margin-bottom:16px"><div><div class="kicker">${esc(fmtDate(e.date, { weekday: "long", month: "long", day: "numeric" }))}</div><h2 class="num ${e.pnl != null ? cls(e.pnl) : ""}" style="font-size:34px;margin-top:4px">${e.pnl != null ? money(e.pnl) : esc(e.title)}</h2></div>
          <div class="row"><a class="btn sm" href="${esc(e.url)}" target="_blank" rel="noopener">${ICONS.ext}Notion</a><button class="btn sm" data-day="${e.date}">Full day</button></div></div>
          ${propChips(e)}<div style="margin-top:20px">${reviewHTML(e)}</div></div>
        <div class="grid" style="align-content:start">
          <div class="card"><h3>Review score trend <span class="r">last ${hist.length}</span></h3>${A.areaChart(hist.map((h) => ({ date: h.date, v: h.v, p: h.v })), { h: 160, w: 420, zero: false, labels: false, color: "var(--acc2)" })}</div>
          <div class="card"><h3>Recurring red flags <span class="r">last 40 entries</span></h3>${Object.keys(flagCount).length ? Object.entries(flagCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="between" style="padding:6px 0"><span>${esc(k)}</span><span class="chip loss num">${v}</span></div>`).join("") : `<p class="mut">None found</p>`}</div>
        </div>
        <div class="card spanall"><h3>Journal — what you wrote</h3><div class="nc">${A.renderBlocks(e.blocks, { open: true })}</div></div>
      </div>`;
    A.wireTopbar(main);
    $("#rvDate", main).onchange = (ev) => { const d = ev.target.value; const near = withText.reduce((b, x) => (Math.abs(parseISO(x.date) - parseISO(d)) < Math.abs(parseISO(b.date) - parseISO(d)) ? x : b), withText[0]); location.hash = "#review/" + near.date; };
    $$("[data-day]", main).forEach((el) => el.addEventListener("click", () => openDay(el.dataset.day)));
  };

  // ================================================================ ANALYTICS
  A.VIEWS.analytics = (main, rest) => {
    const range = rest[0] || "all";
    const now = new Date();
    const since = { "30d": addDays(now, -30), "90d": addDays(now, -90), ytd: new Date(now.getFullYear(), 0, 1), all: new Date(2000, 0, 1) }[range] || new Date(2000, 0, 1);
    const list = A.J.filter((e) => e.d >= since);
    const s = A.stats(list), t = list.filter((e) => e.traded && e.pnl != null);
    const group = (fn) => { const g = {}; t.forEach((e) => { const k = fn(e); if (k == null) return; (g[k] ||= []).push(e); }); return g; };
    const wd = group((e) => e.d.getDay());
    const byWd = [1, 2, 3, 4, 5].map((d) => { const a = wd[d] || []; const ss = A.stats(a); return { label: DOW[d], v: ss.net, sub: `${a.length} days · ${pct(ss.winRate)} WR` }; });
    const mo = group((e) => e.date.slice(0, 7));
    const byMo = Object.keys(mo).sort().map((k) => { const ss = A.stats(mo[k]); return { label: MONTHS[+k.slice(5) - 1].slice(0, 3), v: ss.net, sub: `${mo[k].length} days · ${pct(ss.winRate)} WR` }; });
    const md = group((e) => e.m);
    const byModel = Object.entries(md).map(([k, a]) => { const ss = A.stats(a); return { k, n: a.length, ...ss }; }).sort((a, b) => b.net - a.net);
    const op = group((e) => e.open);
    const byOpen = Object.entries(op).map(([k, a]) => ({ label: k, v: A.stats(a).net, sub: `${a.length} days · ${pct(A.stats(a).winRate)} WR` }));
    const buckets = [-2000, -1000, -500, -250, 0, 250, 500, 1000, 2000, Infinity];
    const hist = buckets.slice(0, -1).map((b, i) => ({ label: i === 0 ? "<-1k" : b === 2000 ? "2k+" : (b >= 0 ? "+" : "") + (Math.abs(b) >= 1000 ? b / 1000 + "k" : b), v: t.filter((e) => e.pnl >= (i === 0 ? -Infinity : b) && e.pnl < buckets[i + 1]).length, color: b < 0 ? "var(--loss)" : "var(--win)" }));
    const flags = {}; list.forEach((e) => autoReview(e).flags.forEach((f) => { (flags[f.k] ||= { n: 0, pnl: 0 }); flags[f.k].n++; flags[f.k].pnl += e.pnl || 0; }));
    let dd = 0, peak = 0; const ddc = s.curve.map((c) => { peak = Math.max(peak, c.v); dd = c.v - peak; return { date: c.date, v: dd, p: c.p }; });
    const flagged = t.filter((e) => autoReview(e).flags.length), clean = t.filter((e) => !autoReview(e).flags.length);
    const bestWd = byWd.slice().sort((a, b) => b.v - a.v)[0], worstWd = byWd.slice().sort((a, b) => a.v - b.v)[0];
    main.innerHTML = A.topbar("Analytics", "Where the edge is — and where it leaks.", `<div class="seg">${["30d", "90d", "ytd", "all"].map((r) => `<button class="${range === r ? "on" : ""}" onclick="location.hash='#analytics/${r}'">${r.toUpperCase()}</button>`).join("")}</div>`) +
      `<div class="grid g6">
        ${tile("Net P&L", money(s.net, { dec: 0 }), `${s.days} days traded`, "", cls(s.net))}${tile("Win rate", pct(s.winRate), `${s.wins}W / ${s.losses}L / ${s.be}BE`)}
        ${tile("Profit factor", isFinite(s.pf) ? s.pf.toFixed(2) : "∞", "")}${tile("Expectancy", money(s.exp, { dec: 0 }), "per day traded", "", cls(s.exp))}
        ${tile("Best / worst", `<span style="font-size:.72em"><span class="win">${money(s.best, { dec: 0 })}</span><span class="dim"> / </span><span class="loss">${money(s.worst, { dec: 0 })}</span></span>`, "")}${tile("Max drawdown", money(s.mdd, { dec: 0 }), `${s.noTrade} no-trade days · ${s.blown} blown`, "", "loss")}
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Equity curve</h3>${A.areaChart(s.curve, { h: 240 })}</div>
        <div class="card"><h3>Drawdown</h3>${A.areaChart(ddc, { h: 240, color: "var(--loss)" })}</div>
        <div class="card"><h3>P&L by weekday</h3>${A.barChart(byWd)}</div>
        <div class="card"><h3>P&L by month</h3>${A.barChart(byMo)}</div>
        <div class="card"><h3>10am 4H PO3 model performance</h3><table class="tbl"><thead><tr><th>Model</th><th class="r">Days</th><th class="r">Win rate</th><th class="r">Net</th><th class="r">Avg</th></tr></thead><tbody>
          ${byModel.map((x) => `<tr><td>${esc(x.k)}</td><td class="r num">${x.n}</td><td class="r num">${pct(x.winRate)}</td><td class="r num ${cls(x.net)}">${money(x.net, { dec: 0 })}</td><td class="r num ${cls(x.exp)}">${money(x.exp, { dec: 0 })}</td></tr>`).join("") || `<tr><td colspan="5" class="mut">Fill in the Model / 10am PO3 property in Notion to see this.</td></tr>`}</tbody></table>
          ${byOpen.length ? `<div class="kicker" style="margin-top:18px">By 9:30 behaviour</div>${A.barChart(byOpen, { h: 170 })}` : ""}</div>
        <div class="card"><h3>Outcome mix</h3><div class="row" style="gap:24px;justify-content:center">${A.donut([{ label: "Win", v: s.wins, color: "var(--win)" }, { label: "Loss", v: s.losses, color: "var(--loss)" }, { label: "Breakeven", v: s.be, color: "var(--be)" }, { label: "No trade", v: s.noTrade, color: "var(--info)" }], { label: pct(s.winRate), sub: "win rate" })}
          <div class="legend" style="flex-direction:column;gap:8px"><span><i style="background:var(--win)"></i>Win ${s.wins}</span><span><i style="background:var(--loss)"></i>Loss ${s.losses}</span><span><i style="background:var(--be)"></i>Breakeven ${s.be}</span><span><i style="background:var(--info)"></i>No trade ${s.noTrade}</span></div></div>
          <div class="kicker" style="margin-top:18px">Daily P&L distribution</div>${A.barChart(hist, { h: 170, fmt: (v) => String(v), signed: false })}</div>
        <div class="card"><h3>What your mistakes cost <span class="r">from your journal text</span></h3>
          <div class="grid g2" style="margin-bottom:14px"><div class="stat"><div class="l">Days with red flags</div><div class="v loss">${money(A.stats(flagged).net, { dec: 0 })}</div><div class="s">${flagged.length} days · ${pct(A.stats(flagged).winRate)} WR</div></div><div class="stat"><div class="l">Clean days</div><div class="v ${cls(A.stats(clean).net)}">${money(A.stats(clean).net, { dec: 0 })}</div><div class="s">${clean.length} days · ${pct(A.stats(clean).winRate)} WR</div></div></div>
          ${Object.entries(flags).sort((a, b) => a[1].pnl - b[1].pnl).map(([k, v]) => `<div class="between" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${esc(k)} <span class="dim">×${v.n}</span></span><span class="num ${cls(v.pnl)}">${money(v.pnl, { dec: 0 })}</span></div>`).join("") || `<p class="mut">No flags found</p>`}</div>
        <div class="card"><h3>Edge report</h3><ul class="rv-list">
          <li>Best weekday: <b>${esc(bestWd?.label)}</b> (${moneyTxt(bestWd?.v, 0)}). Worst: <b>${esc(worstWd?.label)}</b> (${moneyTxt(worstWd?.v, 0)}).</li>
          ${byModel[0] ? `<li>Best model: <b>${esc(byModel[0].k)}</b> — ${byModel[0].n} days, ${pct(byModel[0].winRate)} win rate, ${moneyTxt(byModel[0].net, 0)}.</li>` : ""}
          ${byModel.length > 1 ? `<li>Weakest model: <b>${esc(byModel.at(-1).k)}</b> — ${moneyTxt(byModel.at(-1).net, 0)}.</li>` : ""}
          <li>Average win is ${s.avgL ? (s.avgW / Math.abs(s.avgL)).toFixed(2) : "—"}× the average loss; break-even win rate at that ratio is ${s.avgL ? pct(1 / (1 + s.avgW / Math.abs(s.avgL))) : "—"}.</li>
          <li>Red-flag days vs clean days: ${moneyTxt(A.stats(flagged).net, 0)} vs ${moneyTxt(A.stats(clean).net, 0)}.</li>
          ${s.rCount ? `<li>Logged R: ${s.totalR.toFixed(1)}R over ${s.rCount} days.</li>` : ""}</ul></div>
      </div>`;
    A.wireTopbar(main);
  };

  // ================================================================ PLAYBOOK
  A.VIEWS.playbook = (main) => {
    const c = content(), ed = EDIT.playbook, today = iso(new Date());
    const items = c.checklist, ck = A.store.get("check." + today, {});
    const md = {}; A.J.filter((e) => e.traded && e.m).forEach((e) => (md[e.m] ||= []).push(e));
    const tz = S().localTz;
    const etToLocal = (h, m) => { const now = new Date(); const et = A.tzParts(now, "America/New_York"); const diff = (et.h * 60 + et.mi) - (now.getHours() * 60 + now.getMinutes()); let lm = h * 60 + m - diff; lm = ((lm % 1440) + 1440) % 1440; return `${(Math.floor(lm / 60) % 12) || 12}:${String(lm % 60).padStart(2, "0")} ${lm >= 720 ? "pm" : "am"}`; };
    const times = c.times.map(parseTime).filter(Boolean);
    const ul = (arr) => `<ul class="rv-list">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    main.innerHTML = A.topbar("Playbook", ed ? "Editing — click any text to change it. Enter adds a line, ✕ deletes. Save when done." : "Your checklist and models. Click ✎ Edit to change anything.", editBar("playbook")) +
      `<div class="grid g3">
        <div class="card span2 glow"><div class="between"><h3 style="margin:0">Pre-trade checklist${ed ? "" : " · " + esc(fmtDate(today))}</h3>${ed ? "" : `<button class="btn sm ghost" id="ckReset">Reset</button>`}</div>
          ${ed ? `<div style="margin-top:14px">${edList("checklist", items)}</div>` : `<div class="meter" style="margin:14px 0 18px"><i id="ckBar"></i></div>
          <div id="ckList">${items.map((it, i) => `<div class="check ${ck[i] ? "on" : ""}" data-i="${i}"><span class="box"></span><span>${esc(it)}</span></div>`).join("") || `<p class="mut">Click ✎ Edit to add your checklist.</p>`}</div>
          <div id="ckVerdict" style="margin-top:14px;font:700 20px var(--font-display)"></div>`}</div>
        <div class="card"><h3>The 10am 4H PO3</h3>${po3Svg()}
          ${ed ? `<div class="kicker" style="margin:12px 0 8px">Notes</div>${edList("po3", c.po3)}` : c.po3.length ? `<div style="font-size:14px;margin-top:8px">${ul(c.po3)}</div>` : ""}
          <div class="kicker" style="margin:16px 0 8px">Time map</div>
          ${ed ? edList("times", c.times, "One per line: Name @ HH:MM (ET, 24-hour), e.g. NY open @ 09:30") : `<table class="tbl"><thead><tr><th>Event</th><th class="r">ET</th><th class="r">Local</th></tr></thead><tbody>${times.map((t) => `<tr><td>${esc(t.k)}</td><td class="r num">${(t.h % 12) || 12}:${String(t.m).padStart(2, "0")}${t.h >= 12 ? "pm" : "am"}</td><td class="r num">${esc(etToLocal(t.h, t.m))}</td></tr>`).join("")}</tbody></table><div class="mut" style="font-size:12px;margin-top:6px">Local = ${esc(tz)}</div>`}</div>
      </div>
      <div class="mt">${ed ? edSections("playbook", c.playbook) : `<div class="grid g2">${c.playbook.map((x) => `<div class="card"><h3>${esc(x.title)}</h3>${ul(x.items)}</div>`).join("")}</div>`}</div>
      ${ed ? "" : `<div class="card mt"><h3>Model scoreboard <span class="r">from your journal</span></h3><div class="grid g4">${Object.entries(md).map(([k, a]) => { const ss = A.stats(a); return `<div class="card" style="padding:16px"><div class="kicker">${esc(k)}</div><div class="num ${cls(ss.net)}" style="font:700 24px var(--font-num);margin:6px 0">${money(ss.net, { dec: 0 })}</div><div class="mut" style="font-size:13px">${a.length} days · ${pct(ss.winRate)} WR · PF ${isFinite(ss.pf) ? ss.pf.toFixed(2) : "∞"}</div></div>`; }).join("") || `<p class="mut">Fill the Model property in Notion.</p>`}</div></div>`}`;
    A.wireTopbar(main);
    wireEditBar(main, "playbook", ["checklist", "playbook", "times", "po3"]);
    if (ed) return;
    const upd = () => { const n = items.filter((_, i) => ck[i]).length; $("#ckBar", main).style.width = (items.length ? (n / items.length) * 100 : 0) + "%"; $("#ckVerdict", main).innerHTML = !items.length ? "" : n === items.length ? `<span class="win">A+ — every line is a yes. Execute the plan.</span>` : `<span class="mut">${items.length - n} line${items.length - n === 1 ? "" : "s"} still a no. "Almost" is a no.</span>`; };
    $$(".check", main).forEach((el) => (el.onclick = () => { const i = el.dataset.i; ck[i] = !ck[i]; el.classList.toggle("on", !!ck[i]); A.store.set("check." + today, ck); upd(); }));
    $("#ckReset", main).onclick = () => { A.store.set("check." + today, {}); A.route(); };
    upd();
  };
  function po3Svg() {
    return `<svg viewBox="0 0 380 200" style="width:100%;height:auto;overflow:visible">
      <line x1="150" y1="20" x2="150" y2="180" stroke="var(--mut)" stroke-width="2"/>
      <rect x="120" y="60" width="60" height="90" rx="4" fill="var(--win)" opacity=".85"/>
      <line x1="40" y1="150" x2="270" y2="150" stroke="var(--line2)" stroke-dasharray="4 4"/><text x="272" y="153" font-size="10">open</text>
      <text x="190" y="178" font-size="11" style="fill:var(--loss)">M — manipulation (9:30 purge)</text>
      <text x="190" y="110" font-size="11" style="fill:var(--win)">D — distribution</text>
      <text x="10" y="145" font-size="11" style="fill:var(--acc2)">A — accumulation</text>
      <text x="190" y="26" font-size="11">target: DOL / HTF PDA</text>
      <path d="M60 148 C 80 142, 100 152, 118 146" stroke="var(--acc2)" fill="none" stroke-width="2"/></svg>`;
  }

  // ================================================================ LIT LAB
  A.VIEWS.lit = (main, rest) => {
    const notes = (A.RAW.notes || []).filter((n) => !QT_RE.test(n.title));
    const groups = [["lit", "LIT x AMD"], ["practice", "LIT Practice"], ["study", "PO3 · MMXM"]];
    const sel = notes.find((n) => n.id === rest[0] || n.id.replace(/-/g, "") === (rest[0] || "").replace(/-/g, "")) || notes.find((n) => n.section === "lit" && (n.path?.length || 0) > 2) || notes[0];
    const icon = (n) => (n.icon?.emoji ? esc(n.icon.emoji) : n.icon?.url ? `<img src="${esc(n.icon.url)}" alt="">` : "📄");
    const practice = practicePages();
    const rv = sel ? A.REV.reviews?.[sel.id] : null;
    main.innerHTML = A.topbar("LIT Lab", "All your LIT notes and practice in one place. Practice pages get reviewed automatically.", `<a class="btn sm primary" href="https://www.notion.so/4368ea2e32438016b43df39fa33cca53" target="_blank" rel="noopener">${ICONS.plus}New practice page</a>`) +
      `<div class="lab"><div class="card tree">${groups.map(([k, l]) => { const ns = notes.filter((n) => n.section === k); return ns.length ? `<div class="grp">${l} · ${ns.length}</div>` + ns.map((n) => `<a href="#lit/${n.id}" class="${n === sel ? "on" : ""}" style="padding-left:${10 + Math.max(0, (n.path?.length || 1) - 2) * 12}px"><span class="ico">${icon(n)}</span><span>${esc(n.title)}</span></a>`).join("") : ""; }).join("")}
        <div class="grp">Progress</div><div style="padding:0 10px;font-size:13px" class="mut">${practice.length} practice pages · ${notes.filter((n) => n.section === "lit").length} LIT lessons</div></div>
        <div class="grid" style="align-content:start">${sel ? `<div class="card"><div class="between"><div><div class="kicker">${esc((sel.path || []).slice(0, -1).join(" / "))}</div><h2 style="margin-top:6px;font-size:28px">${icon(sel)} ${esc(sel.title)}</h2></div><a class="btn sm" href="${esc(sel.url)}" target="_blank" rel="noopener">${ICONS.ext}Notion</a></div>
          ${rv ? `<div class="card glow" style="margin-top:16px;padding:16px">${reviewHTML({ id: sel.id }, { full: true })}</div>` : sel.section === "practice" ? `<p class="mut" style="margin-top:12px;font-size:13px">Practice pages are reviewed against your LIT notes on the next sync (needs an Anthropic key in sync/.env).</p>` : ""}
          <div class="nc" style="margin-top:18px">${A.renderBlocks(sel.blocks, { open: false }) || `<p class="mut">Empty page.</p>`}</div></div>` : `<div class="card empty">No notes synced yet.</div>`}</div></div>`;
    A.wireTopbar(main);
  };

  // ================================================================ MINDSET
  A.VIEWS.mindset = (main) => {
    const c = content(), ed = EDIT.mindset;
    const qs = quotes(); let qi = dayIndex() % qs.length;
    const rules = c.rules;
    const today = iso(new Date());
    const pledge = A.store.get("pledge." + today, {});
    const lastFlag = [...A.J].reverse().find((e) => e.traded && autoReview(e).flags.length);
    const lastBlown = [...A.J].reverse().find((e) => e.res === "blown");
    const since = (e) => (e ? Math.floor((Date.now() - e.d) / 864e5) : "—");
    const ul = (arr) => `<ul class="rv-list">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    main.innerHTML = A.topbar("Mindset", ed ? "Editing — click any text to change it. Enter adds a line, ✕ deletes. Save when done." : "Rules, psychology and the words that keep you out of bad decisions.", editBar("mindset")) +
      (ed ? "" : `<div class="card hero glow" style="min-height:230px;display:flex;flex-direction:column;justify-content:center"><div class="bigquote" id="bq"></div><div class="src" id="bqa" style="margin-top:12px"></div>
        <div class="row" style="margin-top:20px"><button class="btn sm" id="bqn">Next quote</button><button class="btn sm primary" id="tiltBtn">${ICONS.flame}I just took a loss — reset</button></div></div>`) +
      `<div class="grid g3 ${ed ? "" : "mt"}">
        <div class="card span2"><h3>Hard rules${ed ? "" : ` · today's pledge <span class="r">${Object.values(pledge).filter(Boolean).length}/${rules.length}</span>`}</h3>
          ${ed ? edList("rules", rules) : (rules.map((r, i) => `<div class="check ${pledge[i] ? "on" : ""}" data-i="${i}"><span class="box"></span><span>${esc(r)}</span></div>`).join("") || `<p class="mut">Click ✎ Edit to add your rules.</p>`) + `<div id="pl" style="margin-top:12px;font:700 18px var(--font-display)"></div>`}</div>
        <div class="grid" style="align-content:start">
          ${ed ? `<div class="card"><h3>Loss reset timer</h3><div class="field"><span>Minutes</span><input type="number" id="edMin" min="1" max="120" value="${esc(c.resetMinutes || 15)}"></div></div>` : `
          <div class="card stat"><div class="l">Days since last blown account</div><div class="v">${since(lastBlown)}</div><div class="s">${lastBlown ? esc(fmtDate(lastBlown.date)) : ""}</div></div>
          <div class="card stat"><div class="l">Days since a red-flag session</div><div class="v">${since(lastFlag)}</div><div class="s">${lastFlag ? esc(fmtDate(lastFlag.date)) + " · " + esc(autoReview(lastFlag).flags.map((f) => f.k).join(", ")) : ""}</div></div>
          <div class="card"><h3>Add a quote</h3><div class="row"><input type="text" id="qadd" placeholder="Something you need to hear…"><button class="btn sm" id="qaddB">Add</button></div></div>`}
        </div>
      </div>
      <div class="mt">${ed ? edSections("mindset", c.mindset) : `<div class="grid g2">${c.mindset.map((x) => `<div class="card"><h3>${esc(x.title)}</h3>${ul(x.items)}</div>`).join("")}</div>`}</div>
      <div class="card mt"><h3>Quotes</h3>${ed ? edList("quotes", c.quotes, "One per line. Add the author after a dash: Quote — Author") : `<div class="grid g2">${qs.map((q) => `<blockquote style="margin:0;padding:10px 14px;border-left:3px solid var(--acc);background:var(--surface2);border-radius:0 10px 10px 0">${esc(q.q)}${q.a ? `<div class="mut" style="font-size:12px;margin-top:4px">— ${esc(q.a)}</div>` : ""}</blockquote>`).join("")}</div>`}</div>`;
    A.wireTopbar(main);
    wireEditBar(main, "mindset", ["rules", "mindset", "quotes", "resetMinutes"], (cc) => { const m = +$("#edMin", main).value; if (m > 0) cc.resetMinutes = m; });
    if (ed) return;
    const showQ = () => { $("#bq", main).innerHTML = `<span class="q">“</span>${esc(qs[qi].q)}<span class="q">”</span>`; $("#bqa", main).textContent = qs[qi].a ? "— " + qs[qi].a : ""; };
    $("#bqn", main).onclick = () => { qi = (qi + 1) % qs.length; showQ(); }; showQ();
    const upd = () => { const n = Object.values(pledge).filter(Boolean).length; $("#pl", main).innerHTML = rules.length && n === rules.length ? `<span class="win">Pledged. Now go be boring and profitable.</span>` : ""; };
    $$(".check", main).forEach((el) => (el.onclick = () => { pledge[el.dataset.i] = !pledge[el.dataset.i]; el.classList.toggle("on"); A.store.set("pledge." + today, pledge); upd(); })); upd();
    $("#tiltBtn", main).onclick = tiltReset;
    $("#qaddB", main).onclick = async () => { const v = $("#qadd", main).value.trim(); if (!v) return; const cc = { ...content() }; cc.quotes = [...cc.quotes, v.includes(" — ") ? v : `${v} — You`]; await saveContent(cc); A.route(); };
  };
  function tiltReset() {
    const el = $("#tilt"), mins = content().resetMinutes || 15; let left = mins * 60;
    const rules = hardRules();
    const q = quotes();
    el.innerHTML = `<div class="breathe"></div><div class="kicker">Hands off the mouse. Breathe in 4 · hold 2 · out 4.</div><div class="t num" id="tt">${mins}:00</div>
      <div style="max-width:640px;font:600 20px/1.4 var(--font-display)" id="tq">${esc(rules[0] || q[0].q)}</div>
      <div class="row" style="justify-content:center"><button class="btn" id="tclose">I'm calm — close</button></div>`;
    el.classList.add("on");
    let k = 0;
    const iv = setInterval(() => { left--; $("#tt").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left % 12 === 0) { k++; const all = rules.concat(q.map((x) => x.q)); $("#tq").textContent = all[k % all.length]; } if (left <= 0) { clearInterval(iv); $("#tt").textContent = "Done"; } }, 1000);
    $("#tclose").onclick = () => { if (left > 0 && !confirm(`${Math.ceil(left / 60)} minutes left. The rule is ${mins}. Close anyway?`)) return; clearInterval(iv); el.classList.remove("on"); };
  }

  // ================================================================ ECONOMICS (calendar + headlines)
  const CAT_LABEL = { fed: "Fed & rates", data: "Economic data", policy: "Policy & world", earnings: "Earnings", tech: "Big tech & AI", market: "Market" };
  const CAT_CHIP = { fed: "acc", data: "warn", policy: "loss", earnings: "info", tech: "", market: "" };
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "now" : m < 60 ? m + "m" : m < 1440 ? Math.round(m / 60) + "h" : Math.round(m / 1440) + "d"; };
  async function loadNews(force) {
    if (!A.SERVER) return A.NEWS;
    try { const r = await fetch("/api/news" + (force ? "?force=1" : "")); if (r.ok) { const d = await r.json(); if (d.items) return d; } } catch {}
    return A.NEWS;
  }
  A.VIEWS.news = (main, rest) => {
    const tab = rest[0] === "headlines" ? "headlines" : "calendar";
    const s = S();
    main.innerHTML = A.topbar("Economics", tab === "calendar" ? "Red and orange folder news for the week. Times in ET with your local time." : "The 20 things moving the Nasdaq and S&P 500, summarised so you don't have to research.",
      `<div class="seg"><button class="${tab === "calendar" ? "on" : ""}" onclick="location.hash='#news/calendar'">Economic calendar</button><button class="${tab === "headlines" ? "on" : ""}" onclick="location.hash='#news/headlines'">Headlines</button></div>`) + `<div id="econ"></div>`;
    A.wireTopbar(main);
    const box = $("#econ", main);
    const upcomingHigh = (A.CAL.events || []).filter((e) => s.currencies.includes(e.country) && e.impact === "High" && new Date(e.date) > Date.now()).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (tab === "calendar") {
      const all = (A.CAL.events || []).filter((e) => s.currencies.includes(e.country) && s.impacts.includes(e.impact)).sort((a, b) => (a.date < b.date ? -1 : 1));
      const now = Date.now(), nextHigh = upcomingHigh[0];
      const days = {}; all.forEach((e) => (days[A.tzParts(new Date(e.date), "America/New_York").date] ||= []).push(e));
      const ccys = ["USD", "EUR", "GBP", "JPY", "CNY", "CAD", "AUD", "CHF", "NZD"];
      box.innerHTML = `<div class="grid g3">
        <div class="card span2">${A.CAL.events?.length ? Object.entries(days).map(([d, evs], di) => `<div class="kicker" style="margin:${di ? 18 : 0}px 0 6px">${esc(fmtDate(d, { weekday: "long", month: "short", day: "numeric" }))}${d === A.etNow().date ? " · TODAY" : ""}</div>` +
          evs.map((e) => { const t = new Date(e.date); return `<div class="ev-row ${t < now ? "past" : ""} ${e === nextHigh ? "nextup" : ""}"><span class="num">${esc(A.fmtTime(t, "America/New_York"))}<br><span class="dim" style="font-size:11px">${esc(A.fmtTime(t, s.localTz))} local</span></span><span class="folder ${esc(e.impact)}" title="${esc(e.impact)}"></span><span><b>${esc(e.title)}</b> <span class="chip">${esc(e.country)}</span></span><span class="ev-nums">${e.actual ? `<span>A <b>${esc(e.actual)}</b></span>` : ""}<span>F <b>${esc(e.forecast || "—")}</b></span><span>P <b>${esc(e.previous || "—")}</b></span></span></div>`; }).join("")).join("") || `<div class="empty">No matching events.</div>`
          : `<div class="empty">The economic calendar loads with the sync (ForexFactory). Press Sync, or wait for the next automatic sync.</div>`}</div>
        <div class="grid" style="align-content:start">
          <div class="card glow"><h3>Next red folder</h3>${nextHigh ? `<div style="font:600 20px var(--font-display)">${esc(nextHigh.title)}</div><div class="mut">${esc(fmtDate(A.tzParts(new Date(nextHigh.date), "America/New_York").date))} · ${esc(A.fmtTime(new Date(nextHigh.date), "America/New_York"))} ET</div><div class="num" id="nhcd" style="font:700 30px var(--font-num);margin-top:10px"></div>` : `<p class="mut">None left this week.</p>`}</div>
          <div class="card"><h3>Filters</h3><div class="kicker">Impact</div><div class="chips" style="margin:8px 0 14px">${["High", "Medium", "Low", "Holiday"].map((i) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-imp="${i}" ${s.impacts.includes(i) ? "checked" : ""}> <span class="folder ${i}" style="width:14px;height:11px"></span>${i}</label>`).join("")}</div>
            <div class="kicker">Currencies</div><div class="chips" style="margin-top:8px">${ccys.map((cc) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-ccy="${cc}" ${s.currencies.includes(cc) ? "checked" : ""}>${cc}</label>`).join("")}</div>
            <p class="mut" style="font-size:12px;margin-top:14px">Source: ${esc(A.CAL.source || "ForexFactory")}${A.CAL.syncedAt ? " · synced " + esc(new Date(A.CAL.syncedAt).toLocaleString()) : ""}</p></div>
          <div class="card"><h3>Rules for news days</h3><ul class="rv-list" style="font-size:14px"><li>No position open into a red folder release.</li><li>8:30 data → let the 9:30 open and 10am candle form first.</li><li>FOMC (2pm) days: sit out NY AM; the 2pm 4H PO3 is the only model.</li><li>CPI / NFP: wait for the first 15m candle after the release.</li></ul></div>
        </div></div>`;
      $$("[data-imp]", box).forEach((cb) => (cb.onchange = () => { s.impacts = $$("[data-imp]", box).filter((x) => x.checked).map((x) => x.dataset.imp); A.save(); A.route(); }));
      $$("[data-ccy]", box).forEach((cb) => (cb.onchange = () => { s.currencies = $$("[data-ccy]", box).filter((x) => x.checked).map((x) => x.dataset.ccy); A.save(); A.route(); }));
      if (nextHigh) { const el = $("#nhcd", box); const t = () => { if (!document.body.contains(el)) return clearInterval(iv); el.textContent = cd((new Date(nextHigh.date) - Date.now()) / 60000); }; const iv = setInterval(t, 1000); t(); }
      return;
    }
    // headlines: Top 20 stories moving NQ / ES (ranked, summarised, free — no AI)
    let data = A.NEWS;
    const calEv = (A.CAL.events || []).filter((e) => s.currencies.includes(e.country) && ["High", "Medium"].includes(e.impact) && e.date);
    const upcoming = calEv.filter((e) => new Date(e.date) > Date.now()).sort((a, b) => (a.date < b.date ? -1 : 1));
    const inT = (t) => { const m = Math.round((t - Date.now()) / 60000); return m < 60 ? `in ${m}m` : m < 1440 ? `in ${Math.round(m / 60)}h` : `in ${Math.round(m / 1440)}d`; };
    const dots = (n) => `<span class="imp" title="Importance ${n}/5">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;
    const WHY_DATA = "Scheduled red-folder data: expect a volatility spike at the release. Rule: no position open into it.";
    const card = (it, i) => `<article class="bf">
        <div class="bf-rk num">${i + 1}</div>
        <div class="bf-b"><div class="bf-m"><span class="chip ${CAT_CHIP[it.category] || ""}">${esc(CAT_LABEL[it.category] || "Market")}</span>${dots(it.importance || 3)}<span class="mut num" style="font-size:12px">${esc(it.when || (it.time ? `${ago(it.time)} ago · ${it.publisher || ""}` : ""))}</span></div>
          <h4>${esc(it.headline)}</h4>${it.summary ? `<p>${esc(it.summary)}</p>` : ""}
          ${it.whyItMatters ? `<p class="bf-why"><b>Why it matters for NQ / ES:</b> ${esc(it.whyItMatters)}</p>` : ""}
          ${(it.sources || []).length ? `<div class="bf-src">${it.sources.slice(0, 3).map((x) => /^https?:|^#/.test(x.url || "") ? `<a href="${esc(x.url)}" ${x.url[0] === "#" ? "" : 'target="_blank" rel="noopener"'}>${esc(x.name || "Source")} ${x.url[0] === "#" ? "→" : "↗"}</a>` : "").join("")}</div>` : ""}</div></article>`;
    const render = () => {
      // today's and tomorrow's red-folder events lead the list, then the top stories
      const soon = calEv.filter((e) => e.impact === "High" && Date.parse(e.date) > Date.now() - 6 * 36e5 && Date.parse(e.date) < Date.now() + 36 * 36e5).slice(0, 4).map((e) => {
        const t = new Date(e.date), past = t <= Date.now();
        return { headline: `${e.title}${past ? (e.actual ? ` came in at ${e.actual}` : " released") : ""}`, category: "data", importance: 5,
          when: `${fmtDate(A.tzParts(t, "America/New_York").date, { weekday: "short" })} ${A.fmtTime(t, "America/New_York")} ET${past ? "" : " · " + inT(t)}`,
          summary: `${e.country} red-folder release. Forecast ${e.forecast || "—"}, previous ${e.previous || "—"}${e.actual ? `, actual ${e.actual}` : ""}.`, whyItMatters: WHY_DATA, sources: [{ name: "Economic calendar", url: "#news/calendar" }] };
      });
      const items = [...soon, ...(data.top || [])].slice(0, 20);
      box.innerHTML = `<div class="grid g3">
        <div class="span2">
          <div class="card glow" style="margin-bottom:16px"><div class="between" style="flex-wrap:wrap;gap:8px"><h3 style="margin:0">Top ${items.length || 20} <span class="mut" style="font-weight:400;font-size:13px">what's moving NQ / ES right now</span></h3>${data.syncedAt ? `<span class="chip acc">Updated ${esc(new Date(data.syncedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))}</span>` : ""}</div>
            <p class="mut" style="margin:8px 0 0;font-size:13px">Ranked by impact on the index — Fed, data, policy, mega-caps and AI first. Opinion pieces, stock picks and duplicates are removed. Each story is summarised from the article itself.</p></div>
          ${items.map(card).join("") || `<div class="card empty">Stories load when the dashboard runs through the launcher (http://localhost:4848). Press Refresh.</div>`}
        </div>
        <div class="grid" style="align-content:start">
          <div class="card glow"><h3>Economic events ahead <span class="r">red + orange</span></h3>${upcoming.length ? upcoming.slice(0, 10).map((e) => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row" style="gap:8px;align-items:flex-start"><span class="folder ${esc(e.impact)}" style="margin-top:4px"></span><span style="flex:1;font-weight:600;font-size:14px">${esc(e.title)}</span></div><div class="mut num" style="font-size:12px;margin:3px 0 0 30px">${esc(fmtDate(A.tzParts(new Date(e.date), "America/New_York").date, { weekday: "short" }))} ${esc(A.fmtTime(new Date(e.date), "America/New_York"))} ET · ${inT(new Date(e.date))} · F ${esc(e.forecast || "—")} · P ${esc(e.previous || "—")}</div></div>`).join("") : `<p class="mut">${A.CAL.events?.length ? "No more red or orange folder events this week." : "The economic calendar hasn't loaded yet — press Sync."}</p>`}<a class="btn sm ghost" href="#news/calendar" style="margin-top:12px">Full economic calendar →</a></div>
          <div class="card"><h3>Sources</h3><p class="mut" style="font-size:13px;margin-top:0">Reuters, Bloomberg, WSJ, Barron's, AP, CNBC, MarketWatch and others via Yahoo Finance, plus Federal Reserve press releases and Google News. Free — refreshes every 5 minutes while open.</p>
            <button class="btn sm" id="hlRefresh">${ICONS.sync}Refresh</button></div>
        </div></div>`;
      $("#hlRefresh", box).onclick = async (e) => { e.currentTarget.disabled = true; data = await loadNews(true); render(); A.toast(A.SERVER ? "Refreshed" : "Open http://localhost:4848 for live stories"); };
    };
    render();
    loadNews(false).then((d) => { if (d && d !== data && document.body.contains(box)) { data = d; render(); } });
    const iv = setInterval(async () => { if (!document.body.contains(box)) return clearInterval(iv); const d = await loadNews(false); if (d?.top) { data = d; render(); } }, 5 * 60000);
  };

  // ================================================================ SETTINGS
  // phone access (shown only on the Mac itself; the server refuses /api/phone from other devices)
  async function phoneCard(el) {
    if (!A.SERVER || !el) return;
    let d; try { const r = await fetch("/api/phone"); if (!r.ok) return; d = await r.json(); } catch { return; }
    const draw = () => {
      el.innerHTML = `<div class="card glow" style="margin-bottom:var(--gap)"><div class="between" style="flex-wrap:wrap;gap:10px"><h3 style="margin:0">📱 Open on your phone</h3><button class="btn sm ghost" id="newPin">New PIN</button></div>
        <div class="grid g3" style="margin-top:12px;align-items:start">
          <div><div class="kicker">PIN</div><div class="num" style="font:700 34px var(--font-num);letter-spacing:6px;margin-top:4px">${esc(d.pin)}</div></div>
          <div class="span2"><div class="kicker">Address on the same Wi-Fi</div><div class="num" style="font:600 17px var(--font-num);margin:4px 0 2px;word-break:break-all">${esc(d.host)}</div>
            ${d.ips.length ? `<div class="mut" style="font-size:13px">If that doesn't load: ${d.ips.map((u) => `<span class="num">${esc(u)}</span>`).join(" or ")}</div>` : ""}
            ${d.tailscale.length ? `<div class="mut" style="font-size:13px;margin-top:4px">Away from home (Tailscale): <span class="num">${esc(d.tailscale[0])}</span></div>` : ""}</div>
        </div>
        <ol class="rv-list" style="font-size:13px;margin:12px 0 0;padding-left:18px"><li>Phone on the same Wi-Fi as this Mac. Open the address above in Safari.</li><li>Enter the PIN once — the phone remembers it.</li><li>Share button → <b>Add to Home Screen</b> for an app icon.</li></ol>
        <p class="mut" style="font-size:12px;margin:10px 0 0">The Mac must be on and awake. "New PIN" signs out every phone. Themes and settings are saved per device.</p></div>`;
      $("#newPin", el).onclick = async () => { if (!confirm("Make a new PIN? Phones will need to enter it again.")) return; const r = await fetch("/api/phone", { method: "POST" }); d = await r.json(); draw(); A.toast("New PIN made"); };
    };
    draw();
  }
  A.VIEWS.settings = (main) => {
    const s = S();
    const T = A.THEMES;
    const tf = A.store.get("tfilter", "All"), favs = s.themePool || [], cur = A.themeKey();
    main.innerHTML = A.topbar("Themes & Settings", "Make it yours. Everything saves instantly on this device.") + `<div class="card glow" style="margin-bottom:var(--gap)"><div class="between" style="flex-wrap:wrap"><div><h3 style="margin:0 0 4px">Studio</h3><span class="mut">Complete looks, a colour pad, living backdrops, 20 fonts, surfaces, motion and layout, with undo.</span></div><button class="btn primary" id="openStudio">${ICONS.studio}Open Studio</button></div></div><div id="phoneCard"></div>` +
      `<div class="card"><div class="between" style="flex-wrap:wrap;gap:10px"><h3 style="margin:0">Theme <span class="mut" style="font-weight:400;font-size:13px">${Object.keys(T).length} themes · ★ = favourite</span></h3>
        <div class="row" style="flex-wrap:wrap"><div class="seg" id="tgf">${["All", "★", ...(A.THEME_GROUPS || [])].map((g) => `<button data-g="${g}" class="${tf === g ? "on" : ""}">${g}</button>`).join("")}</div><button class="btn sm" id="shuffle">🎲 Shuffle</button></div></div>
        <label class="switch" style="margin-top:14px">New theme every morning (from your ★ favourites, or all themes if none)<input type="checkbox" id="daily" ${s.themeDaily ? "checked" : ""}></label>
        ${(tf === "All" ? A.THEME_GROUPS || ["All"] : [tf]).map((g) => { const keys = Object.keys(T).filter((k) => (g === "★" ? favs.includes(k) : g === "All" || (T[k].group || "Dark") === g)); return keys.length ? `<div class="kicker" style="margin:20px 0 10px">${esc(g === "★" ? "Favourites" : g)}</div><div class="themes">${keys.map((k) => { const t = T[k]; return `<button class="theme ${cur === k ? "on" : ""}" data-theme="${k}"><div class="pv" style="background:${t.grad.includes("gradient") ? t.grad : t.bg}"><span class="fav ${favs.includes(k) ? "on" : ""}" data-fav="${k}" title="Favourite">★</span><i style="width:70%;background:${t.acc}"></i><i style="width:45%;background:${t.acc2}"></i><i style="width:30%;background:${t.ink};opacity:.5"></i></div><div class="nm">${esc(t.name)}<small>${esc(t.desc)}</small></div></button>`; }).join("")}</div>` : g === "★" ? `<p class="mut">Tap the ★ on any theme to add it here.</p>` : ""; }).join("")}</div>
      <div class="grid g3 mt">
        <div class="card"><h3>Colour & type</h3>
          <div class="field"><span>Accent</span><div class="row"><input type="color" id="acc" value="${s.accent || A.theme().acc}"><input type="color" id="acc2" value="${s.accent2 || A.theme().acc2}"><button class="btn sm ghost" id="accReset">Theme default</button></div></div>
          <div class="field"><span>Font pairing</span><select id="font"><option value="">Theme default</option>${Object.entries(A.FONTS).map(([k, f]) => `<option value="${k}" ${s.font === k ? "selected" : ""}>${esc(f.label)}</option>`).join("")}</select></div>
          <div class="field"><span>Corner radius · ${s.radius}px</span><input type="range" id="radius" min="4" max="30" value="${s.radius}"></div>
          <div class="field"><span>Glass blur · ${s.blur}px</span><input type="range" id="blur" min="0" max="40" value="${s.blur}"></div>
          <label class="switch">Frosted glass cards<input type="checkbox" id="glass" ${s.glass ? "checked" : ""}></label>
          <label class="switch">Animations<input type="checkbox" id="motion" ${s.motion ? "checked" : ""}></label>
          <label class="switch">Compact sidebar<input type="checkbox" id="compactNav" ${s.compactNav ? "checked" : ""}></label></div>
        <div class="card"><h3>Background</h3>
          <div class="seg" id="bgs">${[["live", "Living (Studio)"], ["aurora", "Aurora (animated)"], ["mesh", "Mesh (still)"], ["solid", "Solid"], ["image", "Image"]].map(([k, l]) => `<button data-bg="${k}" class="${s.bgStyle === k ? "on" : ""}">${l}</button>`).join("")}</div>
          <div class="field" style="margin-top:14px"><span>Image URL</span><input type="url" id="bgUrl" placeholder="https://…" value="${s.bgImage && !s.bgImage.startsWith("data:") ? esc(s.bgImage) : ""}"></div>
          <div class="field"><span>…or upload a photo</span><input type="file" id="bgFile" accept="image/*"></div>
          <div class="field"><span>Image dim · ${Math.round(s.bgDim * 100)}%</span><input type="range" id="bgDim" min="0" max="95" value="${Math.round(s.bgDim * 100)}"></div>
          <div class="kicker" style="margin-top:6px">Inspiration presets</div><div class="swatches" style="margin-top:8px">${BG_PRESETS.map((p, i) => `<button class="swatch" data-bgp="${i}" title="${esc(p.n)}" style="background:${p.css}"></button>`).join("")}</div></div>
        <div class="card"><h3>Trading</h3>
          <div class="field"><span>Your name (greeting)</span><input type="text" id="name" value="${esc(s.name)}"></div>
          <div class="field"><span>Breakeven threshold ($)</span><input type="number" id="be" value="${s.beThreshold}"></div>
          <div class="field"><span>Account size for % on P&L card ($)</span><input type="number" id="bal" value="${s.startBalance}"></div>
          <div class="field"><span>Local time zone</span><input type="text" id="tz" value="${esc(s.localTz)}"></div>
          <label class="switch">Show session map on Today<input type="checkbox" id="showTimeline" ${s.showTimeline ? "checked" : ""}></label>
          <label class="switch">Privacy mode (blur $)<input type="checkbox" id="privacy" ${s.privacy ? "checked" : ""}></label></div>
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Data</h3><p class="mut" style="font-size:14px;margin-top:0">Notion: ${A.RAW.syncedAt ? "synced " + esc(new Date(A.RAW.syncedAt).toLocaleString()) : "snapshot only — run the sync (see README)"} · ${A.J.length} journal days · ${(A.RAW.notes || []).length} notes pages · ${Object.keys(A.REV.reviews || {}).length} coach reviews · ${(A.CAL.events || []).length} calendar events</p>
          <div class="row"><button class="btn sm" id="syncNow">${ICONS.sync}Sync now</button><a class="btn sm ghost" href="${esc(NOTION_DB())}" target="_blank" rel="noopener">${ICONS.ext}Trading Journal</a><a class="btn sm ghost" href="https://www.notion.so/4368ea2e3243815fae38e80bc75ba789" target="_blank" rel="noopener">${ICONS.ext}Dashboard HQ</a></div></div>
        <div class="card"><h3>Backup</h3><p class="mut" style="font-size:14px;margin-top:0">Export your theme, checklist ticks and pledges, or move them to another browser.</p>
          <div class="row"><button class="btn sm" id="exp">${ICONS.download}Export</button><label class="btn sm ghost">Import<input type="file" id="imp" accept="application/json" hidden></label><button class="btn sm ghost" id="rst">Reset look</button></div></div>
      </div>`;
    A.wireTopbar(main);
    const upd = (k, v, rerender) => { s[k] = v; A.save(); A.applyTheme(); if (rerender) A.route(); };
    $$("[data-theme]", main).forEach((b) => (b.onclick = (e) => {
      if (e.target.closest("[data-fav]")) { const k = e.target.closest("[data-fav]").dataset.fav; s.themePool = favs.includes(k) ? favs.filter((x) => x !== k) : [...favs, k]; A.save(); A.applyTheme(); return A.route(); }
      s.accent = ""; s.accent2 = ""; s.custom = null; s.themeDaily = false; upd("theme", b.dataset.theme, true);
    }));
    $$("[data-g]", main).forEach((b) => (b.onclick = () => { A.store.set("tfilter", b.dataset.g); A.route(); }));
    $("#shuffle", main).onclick = () => { const ks = Object.keys(T).filter((k) => k !== cur); s.accent = ""; s.accent2 = ""; s.custom = null; s.themeDaily = false; upd("theme", ks[Math.floor(Math.random() * ks.length)], true); };
    $("#daily", main).onchange = (e) => upd("themeDaily", e.target.checked, true);
    $("#acc", main).oninput = (e) => upd("accent", e.target.value); $("#acc2", main).oninput = (e) => upd("accent2", e.target.value);
    $("#accReset", main).onclick = () => { s.accent = ""; upd("accent2", "", true); };
    $("#font", main).onchange = (e) => upd("font", e.target.value);
    $("#radius", main).oninput = (e) => { upd("radius", +e.target.value); e.target.previousElementSibling.textContent = `Corner radius · ${e.target.value}px`; };
    $("#blur", main).oninput = (e) => { upd("blur", +e.target.value); e.target.previousElementSibling.textContent = `Glass blur · ${e.target.value}px`; };
    ["glass", "motion", "compactNav", "showTimeline", "privacy"].forEach((k) => ($("#" + k, main).onchange = (e) => upd(k, e.target.checked)));
    $$("[data-bg]", main).forEach((b) => (b.onclick = () => upd("bgStyle", b.dataset.bg, true)));
    $("#bgUrl", main).onchange = (e) => { s.bgImage = e.target.value.trim(); upd("bgStyle", "image", true); };
    $("#bgFile", main).onchange = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { s.bgImage = r.result; upd("bgStyle", "image", true); } catch { A.toast("Image too large for browser storage — use a smaller one or a URL"); } }; r.readAsDataURL(f); };
    $("#bgDim", main).oninput = (e) => { upd("bgDim", e.target.value / 100); e.target.previousElementSibling.textContent = `Image dim · ${e.target.value}%`; };
    $$("[data-bgp]", main).forEach((b) => (b.onclick = () => { const p = BG_PRESETS[+b.dataset.bgp]; s.bgImage = svgBg(p); upd("bgStyle", "image", true); }));
    $("#name", main).onchange = (e) => upd("name", e.target.value.trim());
    $("#be", main).onchange = (e) => { upd("beThreshold", +e.target.value || 0); A.buildJournal(); };
    $("#bal", main).onchange = (e) => upd("startBalance", +e.target.value || 0);
    $("#tz", main).onchange = (e) => { try { new Intl.DateTimeFormat("en-US", { timeZone: e.target.value }); upd("localTz", e.target.value); } catch { A.toast("Unknown time zone (example: America/Edmonton)"); } };
    $("#syncNow", main).onclick = (e) => A.triggerSync(e.currentTarget);
    $("#exp", main).onclick = () => { const data = { settings: s, content: content(), local: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith("tos.")).map((k) => [k, localStorage.getItem(k)])) }; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "ar15nq-settings.json"; a.click(); };
    $("#imp", main).onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { const d = JSON.parse(t); Object.assign(s, d.settings || {}); Object.entries(d.local || {}).forEach(([k, v]) => localStorage.setItem(k, v)); A.save(); if (d.content) saveContent(d.content); A.applyTheme(); A.route(); A.toast("Imported"); }); };
    $("#rst", main).onclick = () => { const keep = { name: s.name, extraQuotes: s.extraQuotes, beThreshold: s.beThreshold, startBalance: s.startBalance, localTz: s.localTz, myLooks: s.myLooks, widgets: s.widgets, hidden: s.hidden, wsize: s.wsize }; Object.assign(s, A.DEFAULTS, keep); A.save(); A.applyTheme(); A.route(); };
    phoneCard($("#phoneCard", main));
    $("#openStudio", main).onclick = () => A.NQ.openStudio();
  };
  const BG_PRESETS = [
    { n: "Violet nebula", css: "radial-gradient(circle at 30% 30%, #7c3aed, #1e1b4b 60%, #000)", stops: ["#7c3aed", "#1e1b4b", "#050310"] },
    { n: "Gold dust", css: "radial-gradient(circle at 70% 20%, #b8860b, #1c1608 60%, #000)", stops: ["#b8860b", "#2a1f08", "#050403"] },
    { n: "Aurora borealis", css: "linear-gradient(160deg, #064e3b, #0f766e, #1e1b4b)", stops: ["#10b981", "#0f766e", "#0b1030"] },
    { n: "Neon city", css: "linear-gradient(135deg, #831843, #312e81, #0c4a6e)", stops: ["#db2777", "#312e81", "#06283d"] },
    { n: "Blood moon", css: "radial-gradient(circle at 50% 30%, #991b1b, #1c0505 60%, #000)", stops: ["#b91c1c", "#2a0707", "#050101"] },
    { n: "Ocean floor", css: "radial-gradient(circle at 50% 110%, #0369a1, #082f49 55%, #020617)", stops: ["#0284c7", "#082f49", "#020617"] },
    { n: "Sunset", css: "linear-gradient(180deg, #f97316, #db2777 45%, #1e1b4b)", stops: ["#fb923c", "#be185d", "#1e1b4b"] },
    { n: "Rose quartz", css: "linear-gradient(135deg, #fbcfe8, #c4b5fd, #a5f3fc)", stops: ["#fbcfe8", "#c4b5fd", "#a5f3fc"] },
  ];
  function svgBg(p) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1600' height='1000'><defs><radialGradient id='a' cx='25%' cy='25%' r='80%'><stop offset='0' stop-color='${p.stops[0]}'/><stop offset='.55' stop-color='${p.stops[1]}'/><stop offset='1' stop-color='${p.stops[2]}'/></radialGradient><radialGradient id='b' cx='85%' cy='80%' r='50%'><stop offset='0' stop-color='${p.stops[0]}' stop-opacity='.55'/><stop offset='1' stop-color='${p.stops[0]}' stop-opacity='0'/></radialGradient></defs><rect width='100%' height='100%' fill='url(%23a)'/><rect width='100%' height='100%' fill='url(%23b)'/></svg>`;
    return "data:image/svg+xml," + svg.replace(/#/g, "%23").replace(/%23a\)/, "%23a)");
  }
  A.tile = tile; A.autoReview = autoReview; A.reviewFor = reviewFor; A.quotes = quotes; A.newsFor = newsFor; A.content = content;
})();
