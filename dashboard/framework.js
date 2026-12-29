/* ar15.nq — My Trading Framework: command page, checklist, trades, review, performance, risk and process.
   Independent section: it reads the Cycles clock (App.NQ), imported trades (App.TRADES) and the synced Notion journal but never changes them.
   Everything you type is stored in data/framework.js through the local server, with a copy in this browser.
   No chart data is fetched here: prices are typed by you, and anything calculated is labelled "computed". */
(function () {
  "use strict";
  const A = window.App, C = window.TJ_FW, NQ = A.NQ;
  const { $, $$, esc, pct, fmtDate, iso, parseISO, addDays, moneyTxt } = A;

  // ------------------------------------------------------------------ store
  // Every record carries u (last edit). Mac and phone copies are merged record by record, newest wins.
  const MAPS = ["days", "lect", "per"], ONES = ["risk", "defs", "book", "year"];
  const BLANK = () => ({ v: 1, days: {}, log: [], lect: {}, per: {}, risk: { u: 0 }, defs: { u: 0 }, book: { u: 0 }, year: { u: 0, changes: [], gates: {} } });
  function merge(a, b) {
    const o = BLANK(); a = a || {}; b = b || {};
    for (const k of MAPS) { o[k] = { ...(a[k] || {}) }; for (const [i, x] of Object.entries(b[k] || {})) if (!o[k][i] || (x.u || 0) > (o[k][i].u || 0)) o[k][i] = x; }
    for (const k of ONES) { const x = a[k] || {}, y = b[k] || {}; o[k] = Object.assign(o[k], (y.u || 0) > (x.u || 0) ? y : x); }
    const m = new Map((a.log || []).map((x) => [x.id, x])); for (const x of b.log || []) if (!m.has(x.id) || (x.u || 0) > (m.get(x.id).u || 0)) m.set(x.id, x);
    o.log = [...m.values()]; return o;
  }
  let DB = merge(window.TJ_FRAMEWORK, A.store.get("fw", null)), saveT = 0, dirty = 0;
  C.DEFS.forEach((d) => { if (d.preset && !DB.defs[d.k]) DB.defs[d.k] = { ...d.preset }; }); // answers you have already given
  function persist() {
    dirty++;
    try { A.store.set("fw", DB); } catch { /* browser storage full: the server copy still saves */ }
    clearTimeout(saveT); saveT = setTimeout(flush, 500); saved("Saving…");
  }
  async function flush() {
    if (!A.SERVER) return saved("Saved in this browser");
    const at = dirty;
    try {
      const r = await fetch("/api/framework", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(DB) });
      if (!r.ok) throw 0;
      const j = await r.json(); if (j.db && at === dirty) DB = merge(DB, j.db);
      saved("Saved");
    } catch { saved("Saved in this browser only"); }
  }
  const saved = (t) => $$(".fw-saved").forEach((e) => (e.textContent = t));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ------------------------------------------------------------------ dates (futures trading day, New York)
  function today() { const e = NQ.et(); return e.tdow === 6 ? iso(addDays(parseISO(e.tkey), 2)) : e.tdow === 0 ? iso(addDays(parseISO(e.tkey), 1)) : e.tkey; }
  const UI = { date: today(), tab: "command" };
  const shiftDay = (d, n) => { let x = parseISO(d); do x = addDays(x, n); while (x.getDay() === 0 || x.getDay() === 6); return iso(x); };

  // ------------------------------------------------------------------ paths: "day.vp.pw.poc", "day.obs.#id.top", "log.#id.entry"
  function rootOf(path, create) {
    const p = path.split(".");
    if (p[0] === "day") { const d = DB.days[UI.date] || (create ? (DB.days[UI.date] = {}) : {}); return [d, d, p.slice(1)]; }
    if (p[0] === "lect" || p[0] === "per") { const d = DB[p[0]][p[1]] || (create ? (DB[p[0]][p[1]] = {}) : {}); return [d, d, p.slice(2)]; }
    if (p[0] === "log") { const d = DB.log.find((x) => "#" + x.id === p[1]) || {}; return [d, d, p.slice(2)]; }
    return [DB[p[0]], DB[p[0]], p.slice(1)];
  }
  const step = (o, k, create, next) => {
    if (o == null) return undefined;
    if (k[0] === "#") return (Array.isArray(o) ? o : []).find((x) => x.id === k.slice(1));
    if (o[k] == null && create) o[k] = next && next[0] === "#" ? [] : {};
    return o[k];
  };
  function get(path) { let [o, , p] = rootOf(path); for (const k of p) o = step(o, k); return o; }
  function set(path, v) {
    const [r, own, p] = rootOf(path, true); let o = r;
    for (let i = 0; i < p.length - 1; i++) { o = step(o, p[i], true, p[i + 1]); if (o == null) return; }
    if (v === "" || v == null) delete o[p.at(-1)]; else o[p.at(-1)] = v;
    own.u = Date.now(); persist();
  }
  const D = () => DB.days[UI.date] || {};
  const has = (x) => x != null && String(x).trim() !== "";
  const n = (x) => (has(x) && isFinite(+x) ? +x : null);
  const px = (v) => (n(v) == null ? "—" : (+v).toLocaleString("en-US", { maximumFractionDigits: 2 }));
  const r1 = (v, d = 2) => (v == null || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(d) + "R");

  // ------------------------------------------------------------------ form builders (all bound by data-b, all saved as you type)
  const lab = (l, inner, c = "") => `<label class="field fw-f ${c}"><span>${l}</span>${inner}</label>`;
  const txt = (p, l, ph = "", c) => lab(l, `<input type="text" data-b="${p}" value="${esc(get(p) ?? "")}" placeholder="${esc(ph)}">`, c);
  const num = (p, l, ph = "", c) => lab(l, `<input type="number" step="any" inputmode="decimal" data-b="${p}" data-n value="${esc(get(p) ?? "")}" placeholder="${esc(ph)}">`, c);
  const area = (p, l, ph = "", rows = 2) => lab(l, `<textarea rows="${rows}" data-b="${p}" placeholder="${esc(ph)}">${esc(get(p) ?? "")}</textarea>`);
  const sel = (p, l, opts, c) => { const v = get(p) ?? ""; return lab(l, `<select data-b="${p}"><option value="">Choose</option>${opts.map((o) => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}" ${String(v) === String(k) ? "selected" : ""}>${esc(t)}</option>`; }).join("")}</select>`, c); };
  const YNU = [["y", "Yes"], ["n", "No"], ["u", "Unclear"]], YNA = [["y", "Yes"], ["n", "No"], ["na", "N/A"]], YNUA = [...YNU, ["na", "N/A"]];
  const tri = (p, opts = YNU, label = "") => { const v = get(p); return `<span class="fw-tri" role="group" aria-label="${esc(label)}">${opts.map(([k, t]) => `<button type="button" data-tri="${p}" data-v="${k}" class="${k}${v === k ? " on" : ""}" aria-pressed="${v === k}">${t}</button>`).join("")}</span>`; };
  const triRow = (p, l, opts) => `<div class="fw-q"><span>${l}</span>${tri(p, opts, l)}</div>`;
  const tick = (p, l) => { const v = !!get(p); return `<label class="fw-tick ${v ? "on" : ""}"><input type="checkbox" data-c="${p}" ${v ? "checked" : ""}><i></i><span>${l}</span></label>`; };
  const live = (k, arg = "", tag = "div") => `<${tag} data-live="${k}:${arg}">${LIVE[k](arg)}</${tag}>`;
  const act = (a, l, arg = "", c = "sm") => `<button type="button" class="btn ${c}" data-act="${a}" data-arg="${esc(arg)}">${l}</button>`;
  const x = (a, arg) => `<button type="button" class="fw-x" data-act="${a}" data-arg="${esc(arg)}" aria-label="Remove">×</button>`;
  const tag = (t, c = "") => `<span class="chip ${c}">${t}</span>`;
  const src = (k) => ({ EST: tag("Established"), NOTE: tag("Your notes", "acc"), MINE: tag("Your framework", "win"), PROP: tag("Proposed", "info"), ASK: tag("Needs your definition", "warn") }[k]);
  const card = (h, body, c = "", r = "") => `<section class="card ${c}">${h ? `<h3>${h}${r ? `<span class="r">${r}</span>` : ""}</h3>` : ""}${body}</section>`;

  // ------------------------------------------------------------------ vocabulary
  const PV = { NQ: 20, MNQ: 2, ES: 50, MES: 5 }, SESS = ["Asia", "London", "NY AM", "NY Lunch", "NY PM"];
  const dirName = (d) => (d === "long" ? "Long" : d === "short" ? "Short" : "—");

  // ------------------------------------------------------------------ setups: maths, grade, limits
  function calc(t) {
    const e = n(t.entry), s = n(t.stop), g = n(t.target), q = n(t.qty), pv = PV[t.inst], m = t.dir === "short" ? -1 : 1, o = {};
    if (e != null && s != null && e !== s) { o.stopPts = Math.abs(e - s); o.sideOk = (e - s) * m > 0; if (g != null) { o.rr = ((g - e) * m) / o.stopPts; } if (pv && q) o.risk = o.stopPts * pv * q; }
    const x1 = n(t.exit);
    if (n(t.rMan) != null) o.r = n(t.rMan); else if (x1 != null && o.stopPts) o.r = ((x1 - e) * m) / o.stopPts;
    if (o.risk == null && n(t.riskUsd) > 0) o.risk = +t.riskUsd;
    if (n(t.net) != null) o.pnl = n(t.net); else if (x1 != null && e != null && pv && q) o.pnl = (x1 - e) * m * pv * q - (n(t.fees) || 0);
    if (o.r == null && o.pnl != null && o.risk) o.r = o.pnl / o.risk;
    return o;
  }
  function grade(t) {
    const c = t.crit || {}, B = t.model === "B", nm = Object.fromEntries(C.CRITERIA.map((z) => [z[0], z[1]]));
    if (!t.model) return { k: "Not graded", c: "", why: "Choose the execution model." };
    const gates = ["narr", "struct", "toward", "away"], bad = gates.filter((k) => c[k] && c[k] !== "y"), open = C.CRITERIA.filter((z) => !c[z[0]]).map((z) => z[1]);
    if (bad.length) return { k: "No trade", c: "loss", why: bad.map((k) => nm[k]).join(", ") + ": not a clear yes." };
    if (c.inv && c.inv !== "y") return { k: "Invalid", c: "loss", why: "There is no clear invalidation." };
    if (B && c.rbos && c.rbos !== "y") return { k: "Invalid", c: "loss", why: "A market order needs RBOS after the reaction." };
    if (open.length) return { k: "Not graded", c: "", why: `${open.length} of ${C.CRITERIA.length} still to answer.` };
    const low = []; if (c.rr !== "y") low.push("R:R"); if (B ? !["y", "na"].includes(c.ob) : c.ob !== "y") low.push("order block"); if (B && c.lvl !== "y") low.push("price level");
    if (low.length) return { k: "Low quality", c: "warn", why: "Weak " + low.join(", ") + ". Record it and pass." };
    const sup = ["time", "amt", "vp", "ote", "smt"].concat(B ? [] : ["lvl", "rbos"]).filter((k) => c[k] !== "y" && c[k] !== "na");
    return sup.length <= 2 ? { k: "A+", c: "win", why: sup.length ? "Every gate is a yes. Missing: " + sup.map((k) => nm[k]).join(", ") + "." : "Every gate and every supporting item is a yes." } : { k: "Acceptable", c: "info", why: "Every gate is a yes. Missing: " + sup.map((k) => nm[k]).join(", ") + "." };
  }
  const TAKEN = ["open", "closed"], ST = [["idea", "Idea"], ["working", "Limit working"], ["open", "Open"], ["closed", "Closed"], ["skipped", "Passed"], ["missed", "Missed"], ["cancelled", "Cancelled"]];
  const logOf = (date) => DB.log.filter((t) => !t.del && t.date === date).sort((a, b) => ((a.time || "") + a.id < (b.time || "") + b.id ? -1 : 1));
  function limits(date = UI.date) {
    const R = DB.risk, cl = results().filter((z) => z.date === date), t = { length: cl.reduce((s, z) => s + (z.count || 1), 0) + logOf(date).filter((z) => z.status === "open").length }, out = [];
    const pnl = cl.reduce((s, z) => s + (z.pnl || 0), 0); let run = 0; for (const z of cl) { if (z.res === "loss") run++; else if (z.res === "win") run = 0; }
    if (n(R.maxTrades) != null && t.length >= +R.maxTrades) out.push(`Maximum trades reached: ${t.length} of ${R.maxTrades}`);
    if (n(R.maxDay) != null && pnl <= -Math.abs(+R.maxDay)) out.push(`Daily loss limit reached: ${moneyTxt(pnl, 0)}`);
    if (n(R.maxStreak) != null && run >= +R.maxStreak) out.push(`${run} losses in a row`);
    const e = NQ.et(); if (has(R.cutoff) && date === today() && e.key === date) { const [h, m] = R.cutoff.split(":"); if (e.sec >= h * 3600 + m * 60) out.push(`Past the daily cut-off, ${NQ.hm(h * 3600 + m * 60)} ET`); }
    return { out, taken: t.length, pnl, run, unknown: cl.filter((z) => z.pnl == null).length };
  }
  const RISK_F = ["account", "perTrade", "maxDay", "maxTrades", "maxStreak", "cutoff", "maxExp"];
  const riskSet = () => RISK_F.filter((k) => has(DB.risk[k])).length;

  function finalV(d = D()) {
    const f = d.fin || {}, lim = limits(), chk = (d.mode === "B" ? C.CHECK_B : d.mode === "A" ? C.CHECK_A : null), out = [];
    C.FINAL.forEach(([k, q]) => { if (f[k] !== "y") out.push(f[k] ? `${q} ${f[k] === "n" ? "No." : "Unclear."}` : `Not answered: ${q}`); });
    if (!chk) out.push("Choose limit or market"); else { const o = chk.filter(([k]) => !d["ck" + d.mode]?.[k]).length; if (o) out.push(`${o} execution item${o > 1 ? "s" : ""} open`); }
    lim.out.forEach((z) => out.unshift(z));
    return { ok: !out.length, out, answered: C.FINAL.filter(([k]) => f[k]).length };
  }
  function stageDone(k, d = D()) { if (k === "exec") { const c = d.mode === "B" ? C.CHECK_B : d.mode === "A" ? C.CHECK_A : null; return c ? [c.filter(([i]) => d["ck" + d.mode]?.[i]).length, c.length] : [0, 1]; } if (k === "final") return [C.FINAL.filter(([i]) => d.fin?.[i] === "y").length, C.FINAL.length]; const s = C.STAGES.find((z) => z.k === k); return [s.items.filter(([i]) => d.ck?.[k]?.[i]).length, s.items.length]; }
  const ALLST = [...C.STAGES.map((s) => [s.k, s.n]), ["exec", "EXECUTION"], ["final", "FINAL DECISION"]];
  const progress = (d = DB.days[today()] || {}) => ALLST.reduce((o, [k]) => { const [a, b] = stageDone(k, d); return { done: o.done + a, total: o.total + b }; }, { done: 0, total: 0 });
  function adherence(d) { const q = C.REVIEW.filter((r) => r[2]), a = q.map((r) => [d?.rv?.[r[0]], r[2]]).filter(([v]) => v === "y" || v === "n"); return a.length ? a.filter(([v, w]) => (w > 0 ? v === "y" : v === "n")).length / a.length : null; }

  // ------------------------------------------------------------------ live (computed) fragments
  function nowQ() { const e = NQ.et(), m = NQ.market(e), q = NQ.CY.map((c) => [c[1], NQ.quarter(e.since, c)]), w = NQ.windows(e); return { e, m, q, w, now: w.find((z) => z.now), next: w.find((z) => !z.past && !z.now) }; }
  const LIVE = {
    clock() {
      const z = nowQ(); if (!z.m.open) return `<div class="fw-now"><b>Market closed</b><span>${esc(z.m.why)}</span></div>`;
      return `<div class="fw-now">${z.q.slice(0, 3).map(([l, q]) => `<div><span>${l}</span><b>Q${q.q + 1}</b><small>${NQ.dur(q.left)} left</small></div>`).join("")}<div class="${z.now ? "hot" : ""}"><span>${z.now ? "Aligned window" : "Next aligned window"}</span><b>${z.now ? "Q" + z.now.q + " now" : z.next ? NQ.hm(NQ.clockAt(z.next.start)) : "None left"}</b><small>${z.now ? "ends in " + NQ.dur(z.now.end - z.e.since) : z.next ? "in " + NQ.dur(z.next.start - z.e.since) : "for this trading day"}</small></div></div>`;
    },
    prog(k) { const [a, b] = stageDone(k); return `<i class="${a === b ? "full" : ""}" style="--p:${a / b}"></i><b>${a}/${b}</b>`; },
    final() { const f = finalV(); return `<div class="fw-v ${f.ok ? "go" : "stop"}"><b>${f.ok ? "EXECUTE THE PLAN" : "NO TRADE"}</b><span>${f.ok ? "Every question is a yes. Execute at your size, with your stop, and leave it alone." : f.answered ? "The rule is simple: anything important that is unclear means no trade." : "The default answer is no trade. Work through the stages to change it."}</span></div>${f.out.length ? `<ul class="fw-why">${f.out.slice(0, 14).map((z) => `<li class="n">${esc(z)}</li>`).join("")}</ul>` : ""}`; },
    limits() { const l = limits(), R = DB.risk; if (!riskSet()) return `<div class="banner" style="margin:0"><b>Your risk limits are blank.</b> Nothing can warn you until you set them. <a href="#framework/risk">Set risk limits</a></div>`; const k = (t, v, m) => `<div><span>${t}</span><b class="num">${v}${has(m) ? ` <small>/ ${m}</small>` : ""}</b></div>`; return `${l.out.length ? `<div class="fw-v stop"><b>STOP FOR TODAY</b><span>${esc(l.out.join(" · "))}</span></div>` : ""}<div class="fw-kv">${k("Trades taken", l.taken, R.maxTrades)}${k("Closed P&L", `<span class="money">${moneyTxt(l.pnl, 0)}</span>`, has(R.maxDay) ? "−$" + Math.abs(+R.maxDay).toLocaleString() : "")}${k("Losses in a row", l.run, R.maxStreak)}${k("Cut-off ET", has(R.cutoff) ? esc(R.cutoff) : "not set")}</div>${l.unknown ? `<p class="mut" style="margin:8px 0 0;font-size:13px">${l.unknown} closed setup${l.unknown > 1 ? "s have" : " has"} no P&L, so the total is incomplete.</p>` : ""}`; },
    size() {
      const s = DB.risk, pts = n(UI.szPts), risk = n(s.perTrade), t = $("[data-ui=szPts]"); if (risk == null) return `<p class="mut">Set risk per trade first.</p>`; if (pts == null || pts <= 0) return `<p class="mut">Type a stop distance in points.</p>`;
      return `<table class="tbl"><thead><tr><th>Contract</th><th class="r">Risk each</th><th class="r">Maximum</th><th class="r">Actual risk</th></tr></thead><tbody>${Object.entries(PV).map(([k, v]) => { const q = Math.floor(risk / (pts * v) + 1e-9); return `<tr><td><b>${k}</b></td><td class="r num">$${(pts * v).toLocaleString()}</td><td class="r num ${q ? "" : "loss"}">${q || "0, too wide"}</td><td class="r num">${q ? "$" + (q * pts * v).toLocaleString() : "—"}</td></tr>`; }).join("")}</tbody></table>`;
    },
    rpct() { const a = n(DB.risk.account), r = n(DB.risk.perTrade), m = n(DB.risk.maxDay); return a && (r != null || m != null) ? `Computed: ${r != null ? `one loss is ${((r / a) * 100).toFixed(2)}% of the account` : ""}${r != null && m != null ? "; " : ""}${m != null ? `the daily limit is ${((Math.abs(m) / a) * 100).toFixed(2)}%${r ? `, or ${(Math.abs(m) / r).toFixed(1)} full losses` : ""}` : ""}.` : ""; },
    be() { const r = n(UI.beR); return r > 0 ? `<b class="num">${(100 / (1 + r)).toFixed(1)}%</b> <span class="mut">of trades must win just to break even at ${r}R, before fees.</span>` : `<span class="mut">Type an R:R.</span>`; },
    grade(id) { const t = DB.log.find((z) => z.id === id); if (!t) return ""; const g = grade(t); return `<div class="fw-v ${g.c === "win" ? "go" : g.c === "loss" ? "stop" : ""}"><b>${g.k.toUpperCase()}</b><span>${esc(g.why)}</span></div>`; },
    calc(id) { const t = DB.log.find((z) => z.id === id); if (!t) return ""; const c = calc(t), R = DB.risk, w = []; if (c.sideOk === false) w.push("The stop is on the wrong side of the entry."); if (c.rr != null && c.rr <= 0) w.push("The target is on the wrong side of the entry."); if (c.risk && n(R.perTrade) != null && c.risk > +R.perTrade + 0.005) w.push(`This risks ${moneyTxt(c.risk, 0).replace("+", "")}, above your ${moneyTxt(+R.perTrade, 0).replace("+", "")} limit.`); return `<div class="fw-kv">${[["Stop", c.stopPts != null ? px(c.stopPts) + " pts" : "—"], ["Risk", c.risk != null ? "$" + c.risk.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"], ["Planned R:R", c.rr != null ? c.rr.toFixed(2) : "—"], ["Result", c.r != null ? r1(c.r) : "—"], ["P&L", c.pnl != null ? `<span class="money">${moneyTxt(c.pnl)}</span>` : "—"]].map(([a, b]) => `<div><span>${a}</span><b class="num">${b}</b></div>`).join("")}</div>${w.map((z) => `<p class="loss" style="margin:8px 0 0;font-size:14px">${esc(z)}</p>`).join("")}`; },
    adh() { const v = adherence(D()); return v == null ? `<p class="mut" style="margin:0">Answer the six process questions to see today's process score.</p>` : `<div class="row">${A.ring(v, { size: 96, color: v === 1 ? "var(--win)" : v >= 0.7 ? "var(--warn)" : "var(--loss)", label: pct(v) })}<div><b>Process score</b><p class="mut" style="margin:4px 0 0">${v === 1 ? "Every process rule was respected. That is a good session, whatever the result." : "The score counts rules, not money. Fix the process answer first."}</p></div></div>`; },
  };
  const refresh = () => $$("[data-live]").forEach((e) => { const [k, a] = e.dataset.live.split(":"); if (LIVE[k]) { const h = LIVE[k](a); if (e._h !== h) { e.innerHTML = h; e._h = h; } } });

  // ------------------------------------------------------------------ pages
  const V = {};
  const undef = () => C.DEFS.filter((d) => d.must && !DB.defs[d.k]?.ok);
  const dayBar = () => `<div class="fw-day"><button class="btn sm ghost" data-act="day" data-arg="-1" aria-label="Previous day">‹</button><input type="date" data-act-change="pickDay" value="${UI.date}" aria-label="Trading day"><button class="btn sm ghost" data-act="day" data-arg="1" aria-label="Next day">›</button>${UI.date !== today() ? act("today", "Today") : tag("Trading day", "acc")}<span class="fw-saved dim"></span></div>`;

  function five() {
    const z = nowQ(), row = (k, q, inner) => `<div class="fw-5"><i>${k}</i><div><span>${q}</span>${inner}</div></div>`, inp = (p, ph, l) => `<input type="text" data-b="${p}" value="${esc(get(p) ?? "")}" placeholder="${esc(ph)}" aria-label="${l}">`;
    return row("WHEN", "When should I be looking?", inp("day.win", z.m.open && z.next ? `Next aligned window: ${NQ.hm(NQ.clockAt(z.next.start))} ET` : "Example: 9:50 to 10:10 ET", "When")) +
      row("WHERE", "Where is my best order block or price level?", inp("day.where", "Example: 1H bearish order block with MNSR inside", "Where")) +
      row("WHY", "Why should price move towards my objective?", inp("day.nar.sum", "One sentence. If you can't write it, there is no trade.", "Why")) +
      row("IS IT", "Away from protected, towards unprotected?", tri("day.fin.struct", YNU, "Away from protected, towards unprotected")) +
      row("SHOULD I", "Anticipate with a limit, or wait with a market order?", `<div class="seg">${[["A", "Limit"], ["B", "Market"]].map(([k, t]) => `<button type="button" data-act="mode" data-arg="${k}" class="${D().mode === k ? "on" : ""}">${t}</button>`).join("")}</div>`);
  }
  V.command = () => {
    const u = undef(), d = D();
    return `<section class="card glow fw-hero"><div class="fw-mantra">${C.MANTRA.split(". ").map((s) => `<span>${s.replace(/\.$/, "")}.</span>`).join("")}</div>
      <div class="fw-pre"><div class="kicker">Before the session</div><p>${esc(DB.year.statement || C.STATEMENT)}</p>${tick("day.pre", "I have read this and I mean it today")}</div></section>
      ${u.length ? `<div class="banner mt"><b>${u.length} definition${u.length > 1 ? "s are" : " is"} waiting for you:</b> ${u.map((z) => z.t).join(", ")}. The page won't guess them. <a href="#framework/definitions">Settle definitions</a></div>` : ""}
      <div class="fw-2 mt"><div class="grid">${card("Five questions before every trade", five(), "fw-five", "saved with the day")}${card("The hierarchy: one job each", `<ol class="fw-stack">${C.STACK.map(([k, t, j, q, nv]) => `<li><b>${j}</b><div><strong>${t}</strong><span>${q}</span></div><em>${nv}</em></li>`).join("")}</ol>`)}</div>
        <div class="grid">${card("When: Quarterly Theory clock", live("clock") + `<a class="btn sm" href="#cycles" style="margin-top:12px">Open Cycles</a>`, "", "live, New York time")}
        ${card("Today against my limits", live("limits"))}
        ${card("Checklist", ALLST.map(([k, t]) => `<a class="fw-st" href="#framework/checklist"><span>${t}</span><span class="fw-pg" data-live="prog:${k}">${LIVE.prog(k)}</span></a>`).join(""))}</div></div>
      ${card("Mindset", `<div class="fw-prin">${C.PRINCIPLES.map((p) => `<p>${p}</p>`).join("")}</div><p class="mut">I don't need to trade every session or catch every move.</p>${lab("My pre-session statement", `<textarea rows="4" data-b="year.statement" placeholder="${esc(C.STATEMENT)}">${esc(DB.year.statement || "")}</textarea>`)}`, "mt")}`;
  };

  function schematic() {
    const s = UI.sch || "short", f = s === "long" ? (y) => 200 - y : (y) => y, P = [[10, 120], [60, 78], [95, 118], [150, 70], [190, 104], [250, 38], [300, 112], [345, 84], [395, 142], [430, 118], [480, 176]].map(([a, b]) => [a, f(b)]);
    const ln = P.map((p, i) => (i ? "L" : "M") + p.join(",")).join(""), T = (a, y, t, c, an = "middle") => `<text x="${a}" y="${f(y) + 4}" text-anchor="${an}" style="fill:${c}">${t}</text>`, hl = s === "long" ? "low" : "high", lh = s === "long" ? "high" : "low";
    return `<div class="fw-sch"><div class="between"><span class="mut" style="font-size:13px">Schematic, not market data</span><span class="seg">${["short", "long"].map((k) => `<button type="button" data-act="sch" data-arg="${k}" class="${s === k ? "on" : ""}">${k === "long" ? "Long" : "Short"}</button>`).join("")}</span></div>
      <svg viewBox="0 0 680 200" role="img" aria-label="${dirName(s)} example: price sweeps an old ${hl}, forms a protected ${hl}, then delivers to an unprotected ${lh}">
      <line x1="150" x2="262" y1="${f(70)}" y2="${f(70)}" stroke="var(--line2)" stroke-dasharray="4 4"/><rect x="252" y="${Math.min(f(56), f(74))}" width="150" height="18" rx="4" fill="var(--acc)" opacity=".22"/>
      <path d="${ln}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round"/>
      <circle cx="250" cy="${f(38)}" r="6" fill="var(--loss)"/><circle cx="345" cy="${f(84)}" r="6" fill="var(--warn)"/><circle cx="480" cy="${f(176)}" r="6" fill="var(--win)"/>
      ${T(250, 18, `Protected ${hl}: swept, in manipulation`, "var(--loss)")}${T(410, 65, "Order block: business here", "var(--acc2)", "start")}${T(357, 92, `Internal ${hl}: unprotected, can be swept first`, "var(--warn)", "start")}${T(492, 176, `Unprotected ${lh}: objective`, "var(--win)", "start")}${T(150, 58, `old ${hl}`, "var(--mut)")}</svg></div>`;
  }

  V.checklist = () => {
    const d = D(), m = d.mode;
    const head = (i, k, t, q) => `<div class="fw-sh"><i>${i}</i><div><b>${t}</b><span>${q}</span></div><span class="fw-pg" data-live="prog:${k}">${LIVE.prog(k)}</span></div>`;
    return `<div class="fw-2"><div class="grid">${C.STAGES.map((s, i) => `<section class="card">${head(i + 1, s.k, s.n, s.q)}${s.items.map(([k, t]) => tick(`day.ck.${s.k}.${k}`, t)).join("")}</section>`).join("")}
      <section class="card">${head(C.STAGES.length + 1, "exec", "EXECUTION", "Anticipate, or observe?")}<div class="seg">${[["A", "Limit order"], ["B", "Market order"]].map(([k, t]) => `<button type="button" data-act="mode" data-arg="${k}" class="${m === k ? "on" : ""}">${t}</button>`).join("")}</div><p class="mut">${m === "A" ? "Anticipated reaction. The block is qualified before price arrives. RBOS is read in the structure that built it, so you don't wait for a new one." : m === "B" ? "Observed reaction. Price has reached the level and you have seen what it did. RBOS comes after the reaction and before the order." : "Choose one before you go on. The two are never mixed in one trade."}</p>${m ? (m === "A" ? C.CHECK_A : C.CHECK_B).map(([k, t]) => tick(`day.ck${m}.${k}`, t)).join("") : ""}</section>
      <section class="card">${head(C.STAGES.length + 2, "final", "FINAL DECISION", "If anything is unclear: no trade")}${C.FINAL.map(([k, t]) => triRow(`day.fin.${k}`, t)).join("")}</section></div>
      <div class="grid fw-side">${card("Verdict", live("final") + act("newSetup", "Record this trade", "", "primary"), "glow")}${card("Limits", live("limits"))}</div></div>`;
  };

  // ------------------------------------------------------------------ setups (opportunities, taken or not)
  const stName = (s) => (ST.find((z) => z[0] === s) || ["", "Idea"])[1];
  const kindTag = { csv: tag("Imported", "info"), notion: tag("Notion", "acc"), here: tag("Here") };
  const tradeRow = (t) => `<tr class="fw-tr" ${t.src === "notion" ? `data-act="notionDayOpen" data-arg="${t.date}"` : t.src === "csv" ? `data-act="label" data-arg="${esc(t.id)}"` : `data-act="open" data-arg="${esc(t.id)}"`}><td>${esc(fmtDate(t.date, { month: "short", day: "numeric" }))}<br><small class="mut">${esc(t.time || "")}</small></td><td><b>${esc(t.name)}</b><br><small class="mut">${t.model === "A" ? "Limit" : t.model === "B" ? "Market" : "Not labelled"}${t.acct ? " · " + esc(t.acct) : ""}</small></td><td>${kindTag[t.imp ? "csv" : t.src]}</td><td>${t.grade ? tag(t.grade, GC[t.grade]) : `<span class="dim">—</span>`}</td><td>${t.status || "Closed"}</td><td class="r num ${t.pnl > 0 ? "win" : t.pnl < 0 ? "loss" : ""}">${t.pnl != null ? `<span class="money">${moneyTxt(t.pnl, 0)}</span>` : "—"}</td><td class="r num ${t.r > 0 ? "win" : t.r < 0 ? "loss" : ""}">${r1(t.r)}</td></tr>`;
  const tblHead = `<thead><tr><th>Day</th><th>Trade</th><th>From</th><th>Grade</th><th>Status</th><th class="r">P&L</th><th class="r">R</th></tr></thead>`;
  const pending = () => DB.log.filter((t) => !t.del && t.status !== "closed").map((t) => ({ id: t.id, src: "here", date: t.date, time: t.time || "", name: `${t.inst || "Setup"} ${dirName(t.dir)}`, model: t.model, acct: t.acct, grade: gradeK(t), status: stName(t.status) }));
  V.trades = () => {
    const all = results().concat(pending()).sort((a, b) => (a.date + a.time + a.id < b.date + b.time + b.id ? 1 : -1)), show = UI.allLog ? all : all.slice(0, 40), un = all.filter((t) => t.src !== "here" && !t.model).length, at = A.RAW.syncedAt;
    const model = (m) => `<section class="card fw-model"><div class="between"><h3 style="margin:0">${m.name}</h3>${tag(m.tag, m === C.MODEL_A ? "info" : "warn")}</div><p class="mut">${m.sub}</p><ol>${m.steps.map((s) => `<li>${s}</li>`).join("")}</ol></section>`;
    return `<div class="grid g3 fw-in">
      ${card("Import from your platform", `<p class="mut">Drop your CSV anywhere on this page, or choose it. NinjaTrader, Tradovate, TopstepX, Rithmic and most other exports work.</p><label class="btn primary">Choose CSV<input type="file" accept=".csv,.txt,.tsv,text/csv" multiple hidden data-act-change="csv"></label>`)}
      ${card("Log it in Notion", `<p class="mut">Add the day to your Trading Journal with its P&L. It arrives here at the next sync. ${at ? `Last sync: ${esc(new Date(at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }))}.` : "Not synced on this computer yet."}</p><div class="row">${act("sync", "Sync Notion now", "", "")}<a class="btn ghost" href="${esc(A.RAW.journalDatabaseUrl || "https://www.notion.so")}" target="_blank" rel="noopener">Open journal</a></div>`)}
      ${card("Type it in", `<p class="mut">For a paper trade, or one you passed on or missed.</p>${act("newSetup", "Record a trade", "", "")}`)}</div>
      ${card("All trades", all.length ? `${un ? `<p class="mut" style="margin-top:0">${un} ${un > 1 ? "aren't" : "isn't"} labelled as limit or market yet. Click an imported trade to label it here. For a Notion one, fill in <b>Execution Model</b> in Notion.</p>` : ""}<div style="overflow-x:auto"><table class="tbl">${tblHead}<tbody>${show.map(tradeRow).join("")}</tbody></table></div>${all.length > show.length ? act("allLog", `Show all ${all.length}`) : ""}<p class="mut" style="margin-bottom:0;font-size:13px">A day is counted once. If you import a day that is also in Notion, the imported trades give the P&L and take their labels from the Notion page.</p>` : `<p class="mut">No trades yet. Use any of the three ways above.</p>`, "mt")}
      <div class="grid g2 mt">${model(C.MODEL_A)}${model(C.MODEL_B)}</div>
      ${card("Anticipated or observed?", `<div class="grid g2"><div><b>Anticipated reaction (limit)</b><p class="mut">I believe price will react because the block, the narrative and the objective are already in place. My evidence is the structure. My cost is that I am sometimes run over, so the stop has to sit beyond the structure that would prove me wrong.</p></div><div><b>Observed reaction (market)</b><p class="mut">I have seen price react. My evidence is the rejection, the NQ/ES comparison and the RBOS. My cost is a later price and a smaller R:R, so if the entry is far from the level, it is gone.</p></div></div><p class="mut" style="margin:0">About 75% limit and 25% market is your estimate of a normal month. It is a description, not a target.</p>`, "mt")}
      ${card("What the grades mean", `<div class="fw-tiers">${C.TIERS.map(([k, c, t]) => `<div>${tag(k, c)}<span>${t}</span></div>`).join("")}</div><p class="mut" style="margin-bottom:0">Gates: narrative, structure identified, towards unprotected, away from protected.</p>`, "mt")}`;
  };
  function newSetup() {
    const d = D(), e = A.etNow(), pad = A.pad, t = { id: uid(), u: Date.now(), date: UI.date, time: UI.date === today() ? `${pad(e.h)}:${pad(e.mi)}` : "", acct: "Paper", status: "idea", inst: DB.risk.inst || "MNQ", model: d.mode || "", crit: {} };
    if (has(d.where)) t.ob = d.where;
    DB.log.push(t); persist(); openSetup(t.id);
  }
  const fromImport = (z) => { const e = A.tzParts(new Date(z.tIn), "America/New_York"), rk = A.TRADES.db.meta[z.id]?.risk; return { entry: +z.entry, exit: +z.exit, qty: z.qty, dir: z.dir > 0 ? "long" : "short", net: Math.round(z.net * 100) / 100, time: `${A.pad(e.h)}:${A.pad(e.mi)}`, status: "closed", imp: z.id, ...(PV[z.root] ? { inst: z.root } : { inst: "" }), ...(rk ? { riskUsd: rk } : {}) }; };
  function openSetup(id) {
    const t = DB.log.find((z) => z.id === id); if (!t) return; const p = `log.#${id}.`, B = t.model === "B";
    const chipsel = (k, opts) => `<div class="chips fw-pick">${opts.map((o) => `<button type="button" class="chip ${(t[k] || []).includes(o) ? "acc" : ""}" data-act="pick" data-arg="${id}|${k}|${esc(o)}" aria-pressed="${(t[k] || []).includes(o)}">${o}</button>`).join("")}</div>`;
    const imp = (A.TRADES?.db?.trades || []).filter((z) => A.TRADES.tday(z.tIn) === t.date);
    A.openDrawer(`<header><div style="flex:1"><h2>${esc(t.inst || "Setup")} ${dirName(t.dir)}</h2><div class="mut">${esc(fmtDate(t.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" }))} · <span class="fw-saved"></span></div></div><button class="btn sm" data-close>Close</button></header><div class="body fw">
      <div data-live="grade:${id}">${LIVE.grade(id)}</div>
      <div class="fw-g4 mt">${sel(p + "model", "Execution model", [["A", "Limit (Model A)"], ["B", "Market (Model B)"]])}${sel(p + "status", "Status", ST)}${sel(p + "inst", "Contract", Object.keys(PV))}${sel(p + "dir", "Direction", [["long", "Long"], ["short", "Short"]])}${lab("Trading day", `<input type="date" data-b="${p}date" value="${esc(t.date)}">`)}${lab("Time ET", `<input type="time" data-b="${p}time" value="${esc(t.time || "")}">`)}${sel(p + "sess", "Session", SESS)}${sel(p + "acct", "Account", ACCTS)}</div>
      <h4>Prices</h4><div class="fw-g4">${num(p + "entry", "Entry")}${num(p + "stop", "Stop")}${num(p + "target", "Target")}${num(p + "qty", "Contracts")}${num(p + "exit", "Exit")}${num(p + "fees", "Fees $")}${num(p + "net", "Net P&L $ (if known)")}${num(p + "rMan", "Result in R (if known)")}${num(p + "riskUsd", "Risk $ (if no stop)")}</div>
      ${imp.length ? lab("Fill from an imported trade", `<select data-act-change="imp" data-arg="${id}"><option value="">Choose</option>${imp.map((z) => `<option value="${z.id}">${esc(A.fmtTime(new Date(z.tIn), "America/New_York"))} ${esc(z.root)} ${z.dir > 0 ? "long" : "short"} ${z.qty} · ${esc(moneyTxt(z.net, 0))}</option>`).join("")}</select>`) : ""}
      <div data-live="calc:${id}">${LIVE.calc(id)}</div>
      <h4>A+ criteria</h4>${C.CRITERIA.map(([k, l, g]) => `<div class="fw-q"><span>${l}${g === "g" ? ` ${tag("Gate", "loss")}` : g === "r" || (B && g === "rbos") ? ` ${tag("Required", "warn")}` : ""}</span>${tri(`${p}crit.${k}`, ["ote", "smt", "ob", "amt", "vp", "rbos", "lvl"].includes(k) ? YNUA : YNU, l)}</div>`).join("")}
      <h4>What it used</h4><div class="fw-g4">${sel(p + "mnsr", "MNSR based?", [["y", "Yes"], ["n", "No"]])}${sel(p + "isOb", "Order block trade?", [["y", "Yes"], ["n", "No"]])}${sel(p + "rbos", "RBOS timing", ["Before limit entry", "After limit fill", "Before market entry", "Not present"])}${sel(p + "q", "Execution quality", ["5 Flawless", "4 Good", "3 Acceptable", "2 Poor", "1 Broke rules"])}</div>
      <div class="field"><span>SMT / SSMT</span>${chipsel("smt", ["Bullish SMT", "Bearish SMT", "Bullish SSMT", "Bearish SSMT"])}</div><div class="field"><span>Levels</span>${chipsel("lv", ["MNSR", "3:55 high", "3:55 low", "9:30 FP FVG", "9:30 FP wick", "10:00 FP FVG", "10:00 FP wick", "Time open", "OTE", "Volume profile"])}</div>
      <div class="grid g2" style="gap:0 14px">${txt(p + "ob", "Order block")}${txt(p + "obj", "Liquidity objective")}${txt(p + "inv", "Invalidation")}${txt(p + "rx", B ? "Reaction I observed" : "Reaction I anticipate")}</div>
      <h4>Afterwards</h4><div class="field"><span>Mistakes</span>${chipsel("mis", ["FOMO", "Revenge trade", "Oversized", "Entered outside time window", "Against bias / no confirmation", "Removed limit / cut winner", "Moved stop", "Overtraded", "Did not wait for macro"])}</div>${area(p + "les", "Lesson")}${area(p + "note", "Notes")}
      <div class="tr-shots">${(t.shots || []).map((s) => `<span><img src="${esc(s)}" data-lb alt="Chart"><button type="button" data-act="rmShot" data-arg="${id}|${esc(s)}" aria-label="Remove">×</button></span>`).join("")}</div>
      <div class="row mt"><label class="btn sm">Add screenshot<input type="file" accept="image/*" hidden multiple data-act-change="shot" data-arg="${id}"></label>${act("notion", t.nid ? "Update in Notion" : "Send to Notion", id)}${t.nurl ? `<a class="btn sm ghost" href="${esc(t.nurl)}" target="_blank" rel="noopener">Open in Notion</a>` : ""}<span style="flex:1"></span>${act("rmSetup", "Delete", id, "sm ghost")}</div></div>`, (d) => { wire($(".fw", d)); UI.drawer = 1; });
  }

  // ------------------------------------------------------------------ performance: recorded results only
  // three sources, each day counted once: imported trades, then trades recorded here, then Notion journal pages
  const ACCTS = ["Paper", "Eval", "Funded", "Live"], NG = { "A+": "A+", A: "Acceptable", B: "Acceptable", C: "Low quality", F: "Invalid" }, GC = { "A+": "win", Acceptable: "info", "Low quality": "warn", Invalid: "loss", "No trade": "loss" };
  const gradeK = (t) => { const g = grade(t).k; return g === "Not graded" ? "" : g; };
  const yn = (v) => (v === undefined ? undefined : v ? "y" : "n");
  function notionLabels(e) {
    const f = e.fw, o = { acct: { "Paper (framework)": "Paper" }[e.account] || e.account || "", sess: (e.session || [])[0], grade: NG[e.grade] || "" };
    if (!f?.model || f.model === "No trade") return o;
    const smt = (f.smt || []).filter((z) => z !== "None");
    return { ...o, model: /Limit/.test(f.model) ? "A" : "B", mnsr: yn(has(f.mnsr)), isOb: yn(has(f.ob) || (e.poi || []).includes("Order Block")), smt: yn(smt.length > 0), rbos: yn(!!f.rbos && f.rbos !== "Not present"), away: yn(!!f.away), tow: yn(!!f.tow) };
  }
  function results() {
    const J = A.J.filter((e) => !e._csv && !e.fwPush), pageOf = (d) => J.find((e) => e.date === d), imps = A.TRADES?.db?.trades || [], tday = A.TRADES.tday, out = [], used = new Set(), be = A.TRADES.db.cfg?.beTrade ?? 10;
    const sign = (v, band = 0) => (v == null ? null : Math.abs(v) <= band ? "be" : v > 0 ? "win" : "loss");
    const lab = (v) => (v === undefined || v === "" ? undefined : v === "y" ? "y" : "n");
    for (const t of DB.log) {
      if (t.del || t.status !== "closed") continue;
      // a trade typed here that also came in by CSV: same day, contract and side, entry within 5 points
      let z = t.imp ? imps.find((q) => q.id === t.imp) : imps.find((q) => !used.has(q.id) && !DB.log.some((o) => !o.del && o.imp === q.id) && t.acct !== "Paper" && q.root === t.inst && (q.dir > 0 ? "long" : "short") === t.dir && n(t.entry) != null && Math.abs(q.entry - t.entry) <= 5 && tday(q.tIn) === t.date);
      if (z) used.add(z.id);
      const c = calc(z && !t.imp ? { ...t, net: z.net, qty: t.qty || z.qty } : t);
      out.push({ id: t.id, src: "here", imp: !!z, date: t.date, time: t.time || "", name: `${t.inst || z?.root || "Trade"} ${dirName(t.dir)}`, model: t.model, acct: t.acct, sess: t.sess, mnsr: lab(t.mnsr), isOb: lab(t.isOb), smt: t.model ? yn((t.smt || []).length > 0) : undefined, rbos: t.rbos ? yn(t.rbos !== "Not present") : undefined, away: lab(t.crit?.away), tow: lab(t.crit?.toward), grade: gradeK(t), r: c.r, pnl: c.pnl, res: sign(c.pnl ?? c.r, z ? be : 0) });
    }
    const impDays = new Set(imps.map((z) => tday(z.tIn)));
    for (const z of imps) {
      if (used.has(z.id)) continue;
      const e = A.tzParts(new Date(z.tIn), "America/New_York"), d = tday(z.tIn), pg = pageOf(d), rk = A.TRADES.db.meta[z.id]?.risk;
      out.push({ ...(pg ? notionLabels(pg) : {}), id: z.id, src: "csv", date: d, time: `${A.pad(e.h)}:${A.pad(e.mi)}`, name: `${z.root} ${z.dir > 0 ? "Long" : "Short"} ${z.qty}`, r: rk ? z.net / rk : undefined, pnl: Math.round(z.net * 100) / 100, res: sign(z.net, be) });
    }
    const sent = new Set(DB.log.map((t) => (t.del ? "" : (t.nid || "").replace(/-/g, ""))).filter(Boolean));
    for (const e of J) {
      if (!e.traded || impDays.has(e.date) || sent.has(String(e.id).replace(/-/g, ""))) continue;
      const mine = out.filter((t) => t.date === e.date && t.src === "here"), sum = mine.reduce((s, t) => s + (t.pnl || 0), 0);
      if (mine.some((t) => t.acct !== "Paper") || (mine.length && e.pnl != null && Math.abs(sum - e.pnl) <= 1)) continue;
      out.push({ ...notionLabels(e), id: "n" + e.id, src: "notion", date: e.date, time: "", name: "Journal page", count: e.trades || 1, r: typeof e.r === "number" ? e.r : undefined, pnl: e.pnl ?? undefined, status: e.res === "blown" ? "Account blown" : "", res: e.res === "blown" ? "loss" : e.res });
    }
    return out.sort((a, b) => (a.date + a.time + a.id < b.date + b.time + b.id ? -1 : 1));
  }
  const isR = (t) => typeof t.r === "number" && isFinite(t.r);
  const isP = (t) => typeof t.pnl === "number" && isFinite(t.pnl);
  function curve(all, k, ok) { let e = 0, pk = 0, dd = 0; const cv = all.filter(ok).map((z) => { e += z[k]; pk = Math.max(pk, e); dd = Math.min(dd, e - pk); return { d: z.date, date: z.date, r: z[k], p: z[k], v: e }; }); return { cv, tot: e, dd, n: cv.length, avg: cv.length ? e / cv.length : null }; }
  function stat(all) {
    const t = all.filter((z) => isR(z) || isP(z)), w = t.filter((z) => z.res === "win").length, l = t.filter((z) => z.res === "loss").length, P = curve(t, "pnl", isP), R = curve(t, "r", isR), gw = t.reduce((s, z) => s + Math.max(0, z.pnl || 0), 0), gl = t.reduce((s, z) => s - Math.min(0, z.pnl || 0), 0);
    return { n: t.length, w, l, wr: w + l ? w / (w + l) : null, P, R, pf: gl ? gw / gl : null };
  }
  const FILT = [["model", "Model", [["A", "Limit"], ["B", "Market"], ["", "Not labelled"]].map(([k, v]) => [k || "-", v])], ["mnsr", "MNSR", [["y", "MNSR based"], ["n", "Not MNSR"]]], ["isOb", "Order block", [["y", "Order block"], ["n", "No order block"]]], ["smt", "SMT / SSMT", [["y", "With"], ["n", "Without"]]], ["rbos", "RBOS", [["y", "With"], ["n", "Without"]]], ["away", "Away from protected", [["y", "Yes"], ["n", "No or unclear"]]], ["tow", "Targets unprotected", [["y", "Yes"], ["n", "No or unclear"]]], ["sess", "Session", SESS.map((z) => [z, z])], ["acct", "Account", ["Paper", "Eval", "Funded", "Live"].map((z) => [z, z])], ["grade", "Grade", ["A+", "Acceptable", "Low quality", "Invalid", "No trade"].map((z) => [z, z])]];
  const matchF = (t, k, v) => (k === "model" ? (v === "-" ? !t.model : t.model === v) : t[k] === v);
  function rCurve(cv) {
    if (cv.length < 2) return `<p class="mut">The curve appears after two closed setups with a result in R.</p>`;
    const w = 800, h = 220, v = cv.map((z) => z.v), lo = Math.min(0, ...v), hi = Math.max(0, ...v), sp = hi - lo || 1, X = (i) => 46 + (i / (cv.length - 1)) * (w - 60), Y = (q) => 12 + (1 - (q - lo) / sp) * (h - 36);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block" role="img" aria-label="Cumulative result in R">${[lo, 0, hi].filter((z, i, a) => a.indexOf(z) === i).map((z) => `<line x1="46" x2="${w - 14}" y1="${Y(z)}" y2="${Y(z)}" stroke="var(--line2)" stroke-dasharray="${z ? "" : "4 4"}"/><text x="40" y="${Y(z) + 4}" text-anchor="end" font-size="11">${z.toFixed(1)}R</text>`).join("")}<path d="${cv.map((z, i) => (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(z.v).toFixed(1)).join("")}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>${cv.map((z, i) => `<circle cx="${X(i)}" cy="${Y(z.v)}" r="7" fill="transparent" data-tip="<b>${esc(fmtDate(z.d))}</b><br>${r1(z.r)} · total ${r1(z.v)}"/>`).join("")}</svg>`;
  }
  V.performance = () => {
    const F = (UI.f ||= A.store.get("fwf", {})), all = results(), base = all.filter((t) => FILT.every(([k]) => !F[k] || matchF(t, k, F[k]))), s = stat(base);
    const tile = (l, v, u, c = "") => `<div class="card stat"><div class="l">${l}</div><div class="v ${c}">${v}</div><div class="s">${u}</div></div>`, sg = (v) => (v > 0 ? "win" : v < 0 ? "loss" : ""), $m = (v) => `<span class="money">${moneyTxt(v, 0)}</span>`;
    const line = (l, t) => { const z = stat(t); return `<tr><td><b>${l}</b></td><td class="r num">${z.n}</td><td class="r num">${z.wr == null ? "—" : pct(z.wr)}</td><td class="r num ${sg(z.P.tot)}">${z.P.n ? $m(z.P.tot) : "—"}</td><td class="r num ${sg(z.P.avg)}">${z.P.n ? $m(z.P.avg) : "—"}</td><td class="r num">${z.P.n ? $m(z.P.dd) : "—"}</td><td class="r num ${sg(z.R.avg)}">${r1(z.R.avg)}</td><td class="r num">${z.R.n ? r1(z.R.dd, 1) : "—"}</td></tr>`; };
    const th = `<thead><tr><th></th><th class="r">Results</th><th class="r">Win rate</th><th class="r">Net P&L</th><th class="r">Per trade</th><th class="r">Max drawdown</th><th class="r">Avg R</th><th class="r">Max DD, R</th></tr></thead>`;
    const pass = DB.log.filter((t) => !t.del && ["skipped", "missed", "cancelled"].includes(t.status)).length, un = base.filter((t) => !t.model).length;
    return `<div class="tr-filters" style="margin-bottom:16px">${FILT.map(([k, l, o]) => `<select data-act-change="filter" data-arg="${k}" aria-label="${l}"><option value="">${l}: all</option>${o.map(([v, t]) => `<option value="${v}" ${F[k] === v ? "selected" : ""}>${l}: ${t}</option>`).join("")}</select>`).join("")}${Object.values(F).some(Boolean) ? act("clearF", "Clear") : ""}</div>
      ${!all.length ? card("", `<div class="empty"><b>No closed trades yet.</b><p>Import a CSV, sync Notion or type one in. Nothing here is estimated.</p><a class="btn primary" href="#framework/trades">Add trades</a></div>`) : `
      ${s.n < 30 ? `<div class="banner"><b>${s.n} result${s.n === 1 ? "" : "s"} in this view.</b> Small samples swing widely. Treat these numbers as a record, not as proof of an edge.</div>` : ""}
      <div class="grid g6">${tile("Net P&L", s.P.n ? $m(s.P.tot) : "—", `${s.n} results`, sg(s.P.tot))}${tile("Win rate", s.wr == null ? "—" : pct(s.wr), `${s.w}W · ${s.l}L`)}${tile("Expectancy", s.P.n ? $m(s.P.avg) : "—", "per result", sg(s.P.avg))}${tile("Average R", r1(s.R.avg), `${s.R.n} with an R result`, sg(s.R.avg))}${tile("Max drawdown", s.P.n ? $m(s.P.dd) : "—", s.R.n ? r1(s.R.dd, 1) + " in R" : "peak to trough")}${tile("Not taken", pass, "passed, missed, cancelled")}</div>
      ${s.P.n > 1 ? card("P&L curve", A.areaChart(s.P.cv, { h: 260 }), "mt") : ""}
      ${s.R.n > 1 ? card("Result in R", rCurve(s.R.cv), "mt", `${s.R.n} of ${s.n} have an R result`) : ""}
      ${card("Limit against market", `<div style="overflow-x:auto"><table class="tbl">${th}<tbody>${line("Limit (Model A)", base.filter((t) => t.model === "A"))}${line("Market (Model B)", base.filter((t) => t.model === "B"))}${un ? line("Not labelled yet", base.filter((t) => !t.model)) : ""}</tbody></table></div>${un ? `<p class="mut" style="margin-bottom:0">Label them on the <a href="#framework/trades">Trades tab</a>, or set Execution Model in Notion.</p>` : ""}`, "mt")}
      ${(() => { const rows = FILT.filter(([k]) => !["model", "acct"].includes(k)).map(([k, l, o]) => o.map(([v, t]) => [l + ": " + t, base.filter((z) => matchF(z, k, v))]).filter((z) => z[1].length).map((z) => line(z[0], z[1])).join("")).join(""); return card("What each condition adds", rows ? `<div style="overflow-x:auto"><table class="tbl">${th}<tbody>${rows}</tbody></table></div>` : `<p class="mut">Appears once trades are labelled with MNSR, order block, SMT, RBOS and the two structure questions.</p>`, "mt"); })()}
      <p class="mut" style="font-size:13px">A Notion page counts as one result, because it holds one P&L for the day. Imported trades count one by one.</p>`}`;
  };

  // ------------------------------------------------------------------ risk
  V.risk = () => `<div class="banner"><b>These are blank until you decide them.</b> The page doesn't suggest a number. It warns you when a setup or a day breaks one.</div>
    <div class="grid g2" style="align-items:start">${card("My risk rules", `<div class="grid g2" style="gap:0 14px">${num("risk.account", "Account size $")}${num("risk.perTrade", "Risk per trade $")}${num("risk.maxDay", "Maximum daily loss $")}${num("risk.maxTrades", "Maximum trades per day")}${num("risk.maxStreak", "Maximum losses in a row")}${num("risk.maxExp", "Maximum contracts open at once")}${lab("Daily cut-off, ET", `<input type="time" data-b="risk.cutoff" value="${esc(DB.risk.cutoff || "")}">`)}${sel("risk.inst", "Default contract", Object.keys(PV))}</div><p class="mut" data-live="rpct">${LIVE.rpct()}</p>`)}
    <div class="grid">${card("Position size", `${lab("Stop distance in points", `<input type="number" step="any" data-ui="szPts" value="${esc(UI.szPts ?? "")}" placeholder="From entry to structural invalidation">`)}${live("size")}<p class="mut" style="margin-bottom:0">The stop goes where the structure is wrong. Then the size follows. Never the other way round. Slippage and fees come on top.</p>`)}
      ${card("High R:R is not high probability", `${lab("Planned R:R", `<input type="number" step="any" data-ui="beR" value="${esc(UI.beR ?? "")}" placeholder="Example: 5">`)}<p data-live="be">${LIVE.be()}</p><p class="mut" style="margin-bottom:0">A distant target lowers the win rate you need. It also makes that win less likely. Tight stops away from protected structure give the ratio, and only your own record can say whether the hit rate is there.</p>`)}
      ${card("Today against my limits", live("limits"))}</div></div>`;

  // ------------------------------------------------------------------ review
  V.review = () => {
    const d = D(), t = results().filter((z) => z.date === UI.date).concat(pending().filter((z) => z.date === UI.date)), tk = t.filter((z) => z.res || z.status === "Open"), hist = Object.entries(DB.days).filter(([, v]) => adherence(v) != null).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 20);
    return `<div class="fw-2"><div class="grid">${card("Session review", `${sel("day.rm", "What did I do today?", [["A", "Limit trades"], ["B", "Market trades"], ["AB", "Both models"], ["0", "No trade"]])}${C.REVIEW.map(([k, q, w]) => `<div class="fw-q"><span>${q}${w ? ` ${tag("Process", "acc")}` : ""}</span>${tri(`day.rv.${k}`, YNA, q)}</div>`).join("")}${area("day.good", "What did I execute well?", "", 3)}${area("day.imp", "What should I improve?", "", 3)}`)}</div>
      <div class="grid fw-side">${card("Process score", live("adh"), "glow")}${card("Trades that day", t.length ? `<div style="overflow-x:auto"><table class="tbl"><tbody>${t.map(tradeRow).join("")}</tbody></table></div>` : `<p class="mut" style="margin:0">None recorded. A session without a trade is a valid result.</p>`)}
      ${card("Notion", `<p class="mut" style="margin-top:0">${tk.length ? "This sends the session review as its own page. Trades recorded here can be sent from their own window." : "Sends this review to your Trading Journal as a no-trade session."}</p>${act("notionDay", d.nid ? "Update session in Notion" : "Send session to Notion")}${d.nurl ? ` <a class="btn sm ghost" href="${esc(d.nurl)}" target="_blank" rel="noopener">Open</a>` : ""}`)}</div></div>
      ${card("Past reviews", hist.length ? `<table class="tbl"><thead><tr><th>Day</th><th>Process</th><th>Did well</th><th>Improve</th></tr></thead><tbody>${hist.map(([k, v]) => `<tr class="fw-tr" data-act="goDay" data-arg="${k}"><td>${esc(fmtDate(k))}</td><td class="num">${pct(adherence(v))}</td><td>${esc((v.good || "—").slice(0, 120))}</td><td>${esc((v.imp || "—").slice(0, 120))}</td></tr>`).join("")}</tbody></table>` : `<p class="mut">Reviews appear here once you answer the process questions.</p>`, "mt")}`;
  };

  // ------------------------------------------------------------------ process: how much of the plan was followed, day by day
  V.process = () => {
    const y = (UI.year ||= Math.max(2027, +today().slice(0, 4))), sc = [], months = A.MONTHS.map((m, i) => { const last = new Date(y, i + 1, 0).getDate(); let c = ""; for (let q = 1; q <= last; q++) { const d = new Date(y, i, q), k = iso(d); if (d.getDay() % 6 === 0) continue; const v = DB.days[k], a = adherence(v); if (a != null) sc.push(a); c += `<button type="button" data-act="goDay" data-arg="${k}" class="${a == null ? (v ? "p" : "") : a === 1 ? "g" : a >= 0.7 ? "a" : "r"}" data-tip="${esc(fmtDate(k))}<br>${a == null ? (v ? "Started, not reviewed" : "Nothing recorded") : "Process " + pct(a)}" aria-label="${esc(fmtDate(k))}"></button>`; } return `<div><span>${m.slice(0, 3)}</span><div>${c}</div></div>`; }).join("");
    return card(`How much of my process I followed`, `<div class="between" style="flex-wrap:wrap;gap:10px;margin-bottom:14px"><span class="mut">${sc.length ? `${sc.length} day${sc.length > 1 ? "s" : ""} reviewed · average ${pct(sc.reduce((a, b) => a + b, 0) / sc.length)}` : "Fills in as you answer the process questions on the Review tab."}</span><span class="row" style="gap:8px"><button class="btn sm ghost" data-act="yr" data-arg="-1" aria-label="Previous year">‹</button><b class="num">${y}</b><button class="btn sm ghost" data-act="yr" data-arg="1" aria-label="Next year">›</button></span></div>
      <div class="fw-year">${months}</div><div class="chips" style="margin-top:14px"><span class="fw-k g"></span>100% <span class="fw-k a"></span>70% or more <span class="fw-k r"></span>Below 70% <span class="fw-k p"></span>Started, not reviewed</div>`);
  };

  // ------------------------------------------------------------------ playbook, definitions, lectures, automation
  V.playbook = () => `<div class="banner" style="border-color:var(--line2);background:var(--surface)"><b>How to read this page.</b> ${src("EST")} a widely used concept. ${src("NOTE")} written in your Notion, mostly from Ursus' lectures. ${src("MINE")} from your framework brief. ${src("PROP")} wording I propose, yours to keep or change. ${src("ASK")} not settled.</div>
    ${C.BOOK.map((b, i) => card(`${b.t} ${tag(b.job, b.star ? "loss" : "acc")}`, `${b.k === "structure" ? schematic() : ""}<div class="fw-book">${b.b.map(([s, t, nk]) => `<div>${src(s)}<p>${esc(t)}${nk ? ` <a href="${C.NOTES[nk][1]}" target="_blank" rel="noopener">${C.NOTES[nk][0]}</a>` : ""}</p></div>`).join("")}</div>${area("book." + b.k, "My own words", "Add what you learn. It stays with this chapter.")}`, i ? "mt" : "")).join("")}`;
  V.definitions = () => `<p class="mut" style="margin-top:0">A framework you follow for a year needs one meaning per word. Write each rule so that two people would draw the same line on the chart.</p>
    ${C.DEFS.map((d, i) => { const p = `defs.${d.k}.`, v = DB.defs[d.k] || {}; return card(`${d.t} ${v.ok ? tag("Settled", "win") : d.must ? tag("Needs your answer", "warn") : tag("Confirm the wording", "info")}`, `<p style="margin-top:0"><b>${d.q}</b></p><p class="mut">${esc(d.found)}</p>${d.choice ? `<div class="seg" style="margin-bottom:12px">${d.choice.map((c) => `<button type="button" data-act="choice" data-arg="${d.k}|${esc(c)}" class="${v.choice === c ? "on" : ""}">${c}</button>`).join("")}</div>` : ""}${area(p + "txt", "My rule", d.prompts || "Exact and testable", 3)}${area(p + "ex", "Passages and examples", "Paste from a lecture, or link a chart")}<div class="row">${d.sug && !has(v.txt) ? act("sug", "Start from the proposed wording", d.k) : ""}${act("defOk", v.ok ? "Reopen" : "Settle this definition", d.k, v.ok ? "sm ghost" : "sm primary")}${d.src.map((s) => `<a class="btn sm ghost" href="${s[1]}" target="_blank" rel="noopener">${esc(s[0])}</a>`).join("")}</div>`, i ? "mt" : ""); }).join("")}`;

  function segs(txt0) {
    const out = []; let t = "";
    for (let l of String(txt0 || "").split(/\r?\n/)) { l = l.replace(/<[^>]+>/g, "").trim(); if (!l || /^(WEBVTT|\d+$|Kind:|Language:)/.test(l)) continue; const m = l.match(/^(\d{1,2}:)?(\d{1,2}):(\d{2})(?:[.,]\d+)?(?:\s*-->.*)?\s*(.*)$/); if (m) { t = ((m[1] || "").replace(/^0+(?=\d)/, "") + m[2] + ":" + m[3]).replace(/^0:(?=\d\d:)/, "").replace(/^0(?=\d:)/, ""); l = m[4]; if (!l) continue; } if (out.at(-1)?.x !== l) out.push({ t, x: l }); }
    return out;
  }
  const secs = (t) => t.split(":").reduce((a, b) => a * 60 + +b, 0);
  const TDEF = { "MNSR / MSNR": "mnsr", RBOS: "rbos", Protected: "protected", Unprotected: "unprotected", "Order block": "ob" };
  function findIn() {
    const q = UI.term || "", re = q ? new RegExp(C.TERMS[q] || q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null, out = []; if (!re) return out;
    for (const l of C.LECTURES) { const s = segs(DB.lect[l.id]?.tr); s.forEach((g, i) => { if (re.test(g.x) && !(out.at(-1)?.l === l && i - out.at(-1).i < 3)) out.push({ l, i, t: g.t, x: s.slice(Math.max(0, i - 1), i + 3).map((z) => z.x).join(" ") }); }); }
    return out;
  }
  V.lectures = () => {
    const hits = findIn(), n0 = C.LECTURES.filter((l) => has(DB.lect[l.id]?.tr)).length, done = C.LECTURES.filter((l) => DB.lect[l.id]?.done).length;
    return `<div class="banner" style="border-color:var(--line2);background:var(--surface)"><b>What was verified.</b> The three channels exist, and titles, lengths and the chapter lists below come from their public YouTube pages, read on December 29, 2026. YouTube refused caption downloads from the cloud, so no transcript was read and no rule here is credited to a lecture I couldn't read. Paste a transcript and the page searches it for you.</div>
      <div class="grid g3">${card("Get a transcript", `<ol class="fw-ol"><li>Open the video on your Mac.</li><li>Under the title, open “...more” and choose “Show transcript”.</li><li>Select the transcript, copy it and paste it into that lecture below.</li></ol>`)}${card("Progress", `<div class="fw-kv"><div><span>Studied</span><b class="num">${done} / ${C.LECTURES.length}</b></div><div><span>Transcripts</span><b class="num">${n0}</b></div></div><p class="mut" style="margin-bottom:0">Start with the ones marked First. They settle MNSR, RBOS and protected structure.</p>`)}
      ${card("Search every transcript", `<div class="chips fw-pick">${Object.keys(C.TERMS).map((t) => `<button type="button" class="chip ${UI.term === t ? "acc" : ""}" data-act="term" data-arg="${esc(t)}">${t}</button>`).join("")}</div>${n0 ? "" : `<p class="mut" style="margin-bottom:0">Paste one transcript first.</p>`}`)}</div>
      ${UI.term ? card(`${esc(UI.term)}: ${hits.length} passage${hits.length === 1 ? "" : "s"}`, hits.length ? hits.slice(0, 60).map((h, i) => `<div class="fw-hit"><div class="mut">${esc(h.l.who)} · ${esc(h.l.t)} ${h.t ? `· <a href="https://www.youtube.com/watch?v=${h.l.id}&t=${secs(h.t)}s" target="_blank" rel="noopener">${h.t}</a>` : ""}</div><p>${esc(h.x)}</p>${TDEF[UI.term] ? act("toDef", "Add to the definition", i) : ""}</div>`).join("") : `<p class="mut">Nothing found in the transcripts you pasted.</p>`, "mt") : ""}
      ${["Ursus", "NQSimon", "kev.futures"].map((w) => card(w, C.LECTURES.filter((l) => l.who === w).map((l) => { const v = DB.lect[l.id] || {}; return `<details class="fw-lec"><summary><span class="${v.done ? "win" : "dim"}">${v.done ? "✓" : "○"}</span><b>${esc(l.t)}</b>${l.first ? tag("First", "acc") : ""}${has(v.tr) ? tag("Transcript", "win") : ""}<em class="num">${l.len}</em></summary><p>${esc(l.why)}${l.date ? ` <span class="mut">Published ${esc(fmtDate(l.date, { month: "short", day: "numeric", year: "numeric" }))}.</span>` : ""}</p>${l.ch.length ? `<div class="chips">${l.ch.map((c) => { const [t, ...r] = c.split(" "); return `<a class="chip" href="https://www.youtube.com/watch?v=${l.id}&t=${secs(t)}s" target="_blank" rel="noopener">${t} ${esc(r.join(" "))}</a>`; }).join("")}</div>` : ""}<div class="row" style="margin:12px 0"><a class="btn sm" href="https://www.youtube.com/watch?v=${l.id}" target="_blank" rel="noopener">Open on YouTube</a>${tick(`lect.${l.id}.done`, "Studied")}</div>${area(`lect.${l.id}.n`, "What I take from it")}${area(`lect.${l.id}.tr`, "Transcript", "Paste the transcript here", 4)}</details>`; }).join(""), "mt")).join("")}`;
  };
  V.automation = () => { const cnt = {}; C.AUTO.forEach((a) => (cnt[a[1]] = (cnt[a[1]] || 0) + 1)); return `<p class="mut" style="margin-top:0">For later, when you want Claude to watch and paper trade this. Nothing on this page places or simulates an order today. What matters now is recording setups, because your labels are the examples an assistant would learn from.</p>
      <div class="chips" style="margin-bottom:14px">${Object.entries(C.AUTO_CLASS).filter(([k]) => cnt[k]).map(([k, [t, c]]) => tag(`${t}: ${cnt[k]}`, c)).join("")}</div>
      ${card("Every condition, classified", `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Condition</th><th>Class</th><th>How</th><th>Still needed</th></tr></thead><tbody>${C.AUTO.map(([a, c, h, q, g]) => `<tr><td><b>${esc(a)}</b><br><small class="mut">${g}</small></td><td>${tag(C.AUTO_CLASS[c][0], C.AUTO_CLASS[c][1])}</td><td>${esc(h)}</td><td>${esc(q)}</td></tr>`).join("")}</tbody></table></div>`)}
      <div class="grid g2 mt">${card("Data this terminal doesn't have", `<ul class="fw-ol"><li>A live or historical NQ and ES price feed. Needed for levels, SMT, OTE and RBOS.</li><li>Volume by price for futures. Needed for POC, VAH, VAL, HVN and LVN.</li><li>Your exact MNSR, RBOS and FP wick rules.</li></ul><p class="mut" style="margin-bottom:0">Until then every price here is one you typed.</p>`)}
      ${card("Hand-over file", `<p style="margin-top:0">One JSON file with your definitions, rules, plans, setups and reviews, structured so Claude can read it.</p>${act("export", "Download framework JSON", "", "primary")} <label class="btn">Restore from file<input type="file" accept=".json,application/json" hidden data-act-change="restore"></label>`)}</div>`; };

  // ------------------------------------------------------------------ actions
  const editDay = (fn) => { const d = (DB.days[UI.date] ||= {}); fn(d); d.u = Date.now(); persist(); }, redraw = () => { const y = scrollY; document.body.classList.add("fw-still"); A.route(); scrollTo(0, y); setTimeout(() => document.body.classList.remove("fw-still"), 60); };
  const go = (t) => { if (location.hash === "#framework/" + t) redraw(); else location.hash = "#framework/" + t; };
  const ask = (q) => window.confirm(q);
  const ACT = {
    day: (a) => { UI.date = shiftDay(UI.date, +a); redraw(); }, today: () => { UI.date = today(); redraw(); }, goDay: (a) => { UI.date = a; go("review"); },
    sch: (a) => { UI.sch = a; redraw(); }, mode: (a) => { set("day.mode", a); redraw(); }, newSetup: () => newSetup(), sync: () => A.triggerSync($("#syncBtn")), yr: (a) => { UI.year += +a; redraw(); }, notionDayOpen: (d) => A.openDay(d),
    label: (id) => { const z = A.TRADES.db.trades.find((q) => q.id === id); if (!z) return; const d = A.TRADES.tday(z.tIn), pg = A.J.find((e) => e.date === d && !e._csv), l = pg ? notionLabels(pg) : {}, t = { id: uid(), u: Date.now(), date: d, acct: ACCTS.includes(l.acct) ? l.acct : "", sess: l.sess, model: l.model || "", mnsr: l.mnsr, isOb: l.isOb, crit: { ...(l.away === "y" ? { away: "y" } : {}), ...(l.tow === "y" ? { toward: "y" } : {}) }, ...fromImport(z) }; DB.log.push(t); persist(); openSetup(t.id); },
    open: (id) => openSetup(id), allLog: () => { UI.allLog = 1; redraw(); },
    pick: (a, el) => { const [id, k, v] = a.split("|"), t = DB.log.find((z) => z.id === id), s = new Set(t[k] || []); s.has(v) ? s.delete(v) : s.add(v); t[k] = [...s]; t.u = Date.now(); persist(); el.classList.toggle("acc", s.has(v)); el.setAttribute("aria-pressed", s.has(v)); },
    rmShot: (a) => { const [id, s] = a.split("|"), t = DB.log.find((z) => z.id === id); t.shots = t.shots.filter((z) => z !== s); t.u = Date.now(); persist(); openSetup(id); },
    rmSetup: (id) => { if (!ask("Delete this record? An imported trade stays in your list without its labels. A page already sent to Notion stays there.")) return; const i = DB.log.findIndex((z) => z.id === id); DB.log[i] = { id, del: 1, u: Date.now(), date: DB.log[i].date }; persist(); A.closeDrawer(); redraw(); },
    notion: (id, el) => pushNotion(DB.log.find((z) => z.id === id), setupValues, el, () => openSetup(id)), notionDay: (a, el) => { editDay(() => {}); pushNotion(D(), dayValues, el, redraw); },
    clearF: () => { UI.f = {}; A.store.set("fwf", {}); redraw(); },
    choice: (a) => { const [k, v] = a.split("|"); set(`defs.${k}.choice`, v); redraw(); }, sug: (k) => { set(`defs.${k}.txt`, C.DEFS.find((d) => d.k === k).sug); redraw(); },
    defOk: (k) => { const d = C.DEFS.find((z) => z.k === k), v = DB.defs[k] || {}; if (!v.ok && d.choice && !v.choice) return A.toast("Choose one of the two first"); if (!v.ok && !d.choice && !has(v.txt)) return A.toast("Write your rule first"); set(`defs.${k}.ok`, v.ok ? "" : true); redraw(); },
    term: (t) => { UI.term = UI.term === t ? "" : t; redraw(); }, toDef: (i) => { const h = findIn()[+i], k = TDEF[UI.term]; set(`defs.${k}.ex`, ((DB.defs[k]?.ex || "") + `\n${h.l.who}, ${h.l.t}${h.t ? " at " + h.t : ""}: “${h.x}”`).trim()); A.toast("Added to the definition"); },
    export: () => { const b = new Blob([JSON.stringify({ about: "ar15.nq trading framework export", at: new Date().toISOString(), hierarchy: C.STACK, criteria: C.CRITERIA, models: { A: C.MODEL_A, B: C.MODEL_B }, automation: C.AUTO, db: DB }, null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `ar15-framework-${iso(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); },
  };
  const CHG = {
    pickDay: (v) => { if (!v) return; const w = parseISO(v).getDay(); UI.date = w === 6 ? iso(addDays(parseISO(v), 2)) : w === 0 ? iso(addDays(parseISO(v), 1)) : v; redraw(); },
    filter: (v, a) => { UI.f[a] = v; A.store.set("fwf", UI.f); redraw(); },
    imp: (v, id) => { const z = A.TRADES.db.trades.find((q) => q.id === v), t = DB.log.find((q) => q.id === id); if (!z) return; Object.assign(t, fromImport(z), { u: Date.now() }); persist(); openSetup(id); },
    csv: (v, a, el) => A.TRADES.readFiles(el.files),
    shot: async (v, id, el) => { if (!A.SERVER) return A.toast("Open the dashboard from its server to add screenshots"); const t = DB.log.find((q) => q.id === id); for (const f of el.files) { try { const r = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": f.type }, body: f }), j = await r.json(); if (!r.ok) throw new Error(j.error); (t.shots ||= []).push(j.url); } catch (e) { A.toast("Upload failed: " + e.message); } } t.u = Date.now(); persist(); openSetup(id); },
    restore: async (v, a, el) => { try { const j = JSON.parse(await el.files[0].text()); if (!j.db || !Array.isArray(j.db.log)) throw 0; DB = merge(DB, j.db); persist(); A.toast("Restored. The newest version of each record was kept."); redraw(); } catch { A.toast("That isn't a framework export"); } },
  };

  // ------------------------------------------------------------------ Notion: sent only when you press the button
  const planValues = (d) => ({ "QT Timing": d.win, "LITxAMD Narrative": d.nar?.sum, "Order Block": d.where });
  function setupValues(t) {
    const d = DB.days[t.date] || {}, c = calc(t), g = grade(t).k, cl = t.status === "closed", taken = TAKEN.includes(t.status), a = adherence(d);
    return { ...planValues(d), Name: `Framework · ${t.inst || ""} ${dirName(t.dir).toLowerCase()} · ${t.model === "A" ? "Limit" : t.model === "B" ? "Market" : "No model"} · ${cl && c.r != null ? r1(c.r) : stName(t.status)}`, Date: t.date, Session: t.sess ? [t.sess] : [], "Execution Model": taken ? { A: "Limit (Model A)", B: "Market (Model B)" }[t.model] : "No trade", Bias: { long: "Bullish", short: "Bearish" }[t.dir], Account: { Paper: "Paper (framework)", Eval: "Eval", Funded: "Funded" }[t.acct], "Order Block": t.ob || d.where, "MNSR Levels": t.mnsr === "y" ? "MNSR based" : "", "Liquidity Objective": t.obj, "OTE Aligned": t.crit?.ote === "y", "Away From Protected": t.crit?.away === "y", "Towards Unprotected": t.crit?.toward === "y", "SMT / SSMT": t.smt?.length ? t.smt : ["None"], RBOS: t.rbos, "Entry Price": n(t.entry), "Stop Price": n(t.stop), "Target Price": n(t.target), "Risk $": c.risk ?? null, "Potential R:R": c.rr != null ? +c.rr.toFixed(2) : null, "R Multiple": cl && c.r != null ? +c.r.toFixed(2) : null, Result: !taken ? "No Trade" : cl && c.r != null ? (c.r > 0 ? "Win" : c.r < 0 ? "Loss" : "Breakeven") : null, Grade: { "A+": "A+", Acceptable: "A", "Low quality": "C", Invalid: "F", "No trade": "F" }[g], "Execution Quality": t.q, Mistakes: t.mis || [], Lesson: [t.les, t.note].filter(has).join("\n"), "Rules Followed": a == null ? null : a === 1 };
  }
  function dayValues(d) { const tk = results().filter((z) => z.date === UI.date).reduce((s, z) => s + (z.count || 1), 0), a = adherence(d); return { ...planValues(d), Name: `Framework · session review${a != null ? ` · process ${pct(a)}` : ""}`, Date: UI.date, ...(tk ? { "Trades Taken": tk } : { "Execution Model": "No trade", Result: "No Trade" }), Lesson: [has(d.good) && "Executed well: " + d.good, has(d.imp) && "Improve: " + d.imp].filter(Boolean).join("\n"), "Rules Followed": a == null ? null : a === 1 }; }
  async function pushNotion(rec, vals, el, done) {
    if (!A.SERVER) return A.toast("Open the dashboard from its server to send to Notion");
    el.disabled = true; el.textContent = "Sending…";
    try { const r = await fetch("/api/framework/notion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pageId: rec.nid || null, values: vals(rec) }) }), j = await r.json().catch(() => ({ error: "Restart the dashboard server, then try again" })); if (!r.ok) throw new Error(j.error); rec.nid = j.id; rec.nurl = j.url; rec.u = Date.now(); persist(); A.toast("Sent to your Notion journal"); } catch (e) { A.toast("Notion: " + e.message); }
    done();
  }

  // ------------------------------------------------------------------ wiring + route
  function wire(root) {
    if (!root) return;
    root.addEventListener("input", (e) => { const t = e.target; if (t.dataset.b && t.tagName !== "SELECT") { set(t.dataset.b, t.dataset.n !== undefined ? (t.value === "" ? "" : +t.value) : t.value); refresh(); } else if (t.dataset.ui) { UI[t.dataset.ui] = t.value; refresh(); } });
    root.addEventListener("change", (e) => {
      const t = e.target;
      if (t.dataset.b && t.tagName === "SELECT") { set(t.dataset.b, t.value); refresh(); if (/^log\..*\.model$/.test(t.dataset.b)) openSetup(t.dataset.b.split(".")[1].slice(1)); }
      else if (t.dataset.c) { set(t.dataset.c, t.checked ? true : ""); t.closest(".fw-tick").classList.toggle("on", t.checked); refresh(); }
      else if (t.dataset.re !== undefined) redraw();
      else if (t.dataset.actChange) CHG[t.dataset.actChange](t.value, t.dataset.arg, t);
    });
    root.addEventListener("click", (e) => {
      const q = e.target.closest("[data-tri]"); if (q) { const on = get(q.dataset.tri) === q.dataset.v; set(q.dataset.tri, on ? "" : q.dataset.v); $$("button", q.parentNode).forEach((b) => { const v = !on && b === q; b.classList.toggle("on", v); b.setAttribute("aria-pressed", v); }); return refresh(); }
      const b = e.target.closest("[data-act]"); if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.arg, b);
    });
  }
  const TABS = [["Trade the day", [["command", "Command"], ["checklist", "Checklist"], ["trades", "Trades"], ["review", "Review"]]], ["Prove it", [["performance", "Performance"], ["risk", "Risk"], ["process", "Process"]]], ["Know it", [["playbook", "Playbook"], ["definitions", "Definitions"], ["lectures", "Lectures"], ["automation", "Automation"]]]];
  const DAYTABS = ["command", "checklist", "review"];
  A.VIEWS.framework = (main, rest) => {
    const tab = V[rest[0]] ? rest[0] : { setups: "trades", year: "process" }[rest[0]] || "command"; UI.tab = tab;
    main.innerHTML = A.topbar("My Trading Framework", "Time, context, price, structure, narrative, execution. One job each.") + `<div class="fw"><nav class="fw-tabs" aria-label="Framework pages">${TABS.map(([g, t]) => `<div><span>${g}</span><div>${t.map(([k, l]) => `<a href="#framework/${k}" class="${k === tab ? "on" : ""}" ${k === tab ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</div></div>`).join("")}</nav>${DAYTABS.includes(tab) ? dayBar() : ""}${V[tab]()}</div>`;
    A.wireTopbar(main); A.bindTips(main); wire($(".fw", main));
    if (tab === "trades") { const w = $(".fw", main); w.ondragover = (e) => e.preventDefault(); w.ondrop = (e) => { e.preventDefault(); if (e.dataTransfer.files.length) A.TRADES.readFiles(e.dataTransfer.files); }; } const on = $(".fw-tabs a.on", main), bar = $(".fw-tabs", main); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2;
  };
  // closing a setup refreshes the page behind it
  new MutationObserver(() => { if (UI.drawer && !$("#drawer").classList.contains("on")) { UI.drawer = 0; if ((location.hash || "").startsWith("#framework")) redraw(); } }).observe($("#drawer"), { attributes: true, attributeFilter: ["class"] });
  setInterval(() => { if ((location.hash || "").startsWith("#framework")) $$('[data-live^="clock"],[data-live^="limits"]').forEach((e) => (e.innerHTML = LIVE[e.dataset.live.split(":")[0]]())); }, 15000);

  A.ICONS.framework = A.ICONS.home.replace(/>.*<\/svg>$/, '><path d="M12 3 21 8l-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>');
  if (!A.NAV.some((z) => z && z[0] === "framework")) A.NAV.splice(1, 0, ["framework", "My Trading Framework"]);
  A.FRAMEWORK = { get db() { return DB; }, merge, grade, calc, stat, results, limits, progress, segs, setupValues, dayValues };
})();
