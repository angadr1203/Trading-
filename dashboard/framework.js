/* ar15.nq — My Trading Framework: daily plan, order blocks, checklist, setups, performance, risk, review and the 2027 plan.
   Independent section: it reads the Cycles clock (App.NQ) and imported trades (App.TRADES) but never changes them.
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
  const tick = (p, l, sub = "") => { const v = !!get(p); return `<label class="fw-tick ${v ? "on" : ""}"><input type="checkbox" data-c="${p}" ${v ? "checked" : ""}><i></i><span>${l}${sub ? `<small data-live="${sub}">${LIVE[sub.split(":")[0]](sub.split(":")[1])}</small>` : ""}</span></label>`; };
  const live = (k, arg = "", tag = "div") => `<${tag} data-live="${k}:${arg}">${LIVE[k](arg)}</${tag}>`;
  const act = (a, l, arg = "", c = "sm") => `<button type="button" class="btn ${c}" data-act="${a}" data-arg="${esc(arg)}">${l}</button>`;
  const x = (a, arg) => `<button type="button" class="fw-x" data-act="${a}" data-arg="${esc(arg)}" aria-label="Remove">×</button>`;
  const tag = (t, c = "") => `<span class="chip ${c}">${t}</span>`;
  const src = (k) => ({ EST: tag("Established"), NOTE: tag("Your notes", "acc"), MINE: tag("Your framework", "win"), PROP: tag("Proposed", "info"), ASK: tag("Needs your definition", "warn") }[k]);
  const card = (h, body, c = "", r = "") => `<section class="card ${c}">${h ? `<h3>${h}${r ? `<span class="r">${r}</span>` : ""}</h3>` : ""}${body}</section>`;

  // ------------------------------------------------------------------ vocabulary
  const p355 = () => (/AM/.test(DB.defs.p355?.choice || "") ? "3:55 AM" : /PM/.test(DB.defs.p355?.choice || "") ? "3:55 PM" : "3:55");
  const OPENS = [["yo", "Yearly open"], ["mo", "Monthly open"], ["wo", "Weekly open"], ["do", "Daily open"], ["o20", "8:00 PM open"], ["o22", "10:00 PM open"], ["o00", "Midnight open"], ["o830", "8:30 AM open"], ["o930", "9:30 AM open"], ["o10", "10:00 AM open"]];
  const KEYLV = () => [["h355", p355() + " high"], ["l355", p355() + " low"], ["g930", "9:30 FP · FVG", 1], ["w930", "9:30 FP · wick", 1], ["g10", "10:00 FP · FVG", 1], ["w10", "10:00 FP · wick", 1]];
  const LVST = ["Untouched", "Respected", "Swept", "Rejected", "Invalidated"];
  const VPS = [["pw", "Previous week"], ["on", "Overnight"], ["rth", "Previous RTH"]];
  const TFS = ["Weekly", "Daily", "4H", "1H", "30m", "15m", "5m", "3m", "1m"];
  const PV = { NQ: 20, MNQ: 2, ES: 50, MES: 5 };
  const SESS = ["Asia", "London", "NY AM", "NY Lunch", "NY PM"];
  const dirName = (d) => (d === "long" ? "Long" : d === "short" ? "Short" : "—");

  // every price you typed for the day, as ranges
  function levels(d = D()) {
    const o = [], add = (name, a, b, kind) => { a = n(a); b = n(b); if (a == null && b == null) return; if (a == null) a = b; if (b == null) b = a; o.push({ name, lo: Math.min(a, b), hi: Math.max(a, b), kind }); };
    const L = d.lv || {};
    (d.mnsr || []).forEach((m) => m.st !== "Invalidated" && add("MNSR" + (m.tf ? " " + m.tf : ""), m.p, m.p2, "mnsr"));
    KEYLV().forEach(([k, t]) => L[k]?.st !== "Invalidated" && add(t, L[k]?.p, L[k]?.p2, k.slice(1) === "355" ? "355" : "fp"));
    OPENS.forEach(([k, t]) => L[k]?.st !== "Invalidated" && add(t, L[k]?.p, null, "open"));
    VPS.forEach(([k, t]) => { const v = d.vp?.[k] || {}; [["poc", "POC"], ["vah", "VAH"], ["val", "VAL"], ["hvn", "HVN"], ["lvn", "LVN"]].forEach(([f, l]) => add(`${t} ${l}`, v[f], null, "vp")); });
    (d.ote || []).forEach((x) => { const z = oteOf(x); if (z) add("OTE" + (x.tf ? " " + x.tf : ""), z.z[0], z.z[1], "ote"); });
    return o;
  }
  function oteOf(x) {
    const lo = n(x.lo), hi = n(x.hi); if (lo == null || hi == null || hi <= lo || !x.dir) return null;
    const f = (k) => (x.dir === "long" ? hi - (hi - lo) * k : lo + (hi - lo) * k);
    return { lv: [0.5, 0.62, 0.705, 0.79].map((k) => [k, f(k)]), z: [f(0.62), f(0.79)] };
  }
  // facts inside an order block. Listed, never scored.
  function conf(ob, d = D()) {
    const a = n(ob.top), b = n(ob.bot); if (a == null || b == null) return [];
    const hi = Math.max(a, b), lo = Math.min(a, b), t = n(d.tol) || 0;
    return levels(d).filter((l) => l.hi >= lo - t && l.lo <= hi + t);
  }
  function obClass(ob, d = D()) {
    if (ob.st === "Invalidated") return { k: "Invalidated", c: "loss", why: "Remove it from the plan.", rank: 0 };
    const miss = [];
    if (ob.narr !== "y") miss.push("it doesn't clearly fit the narrative");
    if (!has(ob.obj)) miss.push("no objective is written");
    if (ob.side !== "y") miss.push("it isn't clearly positioned away from protected structure");
    if (miss.length) return { k: "No clear directional narrative", c: "warn", why: "Not a trade location: " + miss.join(", ") + ".", rank: 1 };
    if (ob.swept !== "y" || !has(ob.inv)) return { k: "Unfinished", c: "info", why: ob.swept !== "y" ? "It hasn't been shown to sweep liquidity." : "Write what invalidates it.", rank: 2 };
    const c = conf(ob, d).filter((l) => l.kind !== "vp").length;
    return c >= 2 ? { k: "High quality, multiple confluences", c: "win", why: "Narrative, sweep, objective and invalidation are in place. The levels refine the price.", rank: 4 } : { k: "High quality", c: "win", why: "Narrative, sweep, objective and invalidation are in place.", rank: 3 };
  }
  const liveObs = (d = D()) => (d.obs || []).filter((o) => o.st !== "Invalidated" && o.st !== "Used").map((o) => ({ o, c: obClass(o, d) })).sort((a, b) => (b.o.star ? 1 : 0) - (a.o.star ? 1 : 0) || b.c.rank - a.c.rank);
  const obName = (o) => `${o.tf || "OB"} ${o.dir === "short" ? "bearish" : o.dir === "long" ? "bullish" : ""} ${px(o.bot)}–${px(o.top)}`.replace(/\s+/g, " ");

  // the most important rule: away from protected, towards unprotected. Labels are yours; the page only checks they are defended.
  function structure(d = D()) {
    const s = d.st || {}, L = s.dir, rows = d.str || [], out = [], add = (ok, t) => out.push({ ok, t });
    add(!!L && L !== "none", L && L !== "none" ? `Direction chosen: ${dirName(L).toLowerCase()}` : "Choose a direction");
    const wantP = L === "short" ? "high" : "low", wantU = L === "short" ? "low" : "high";
    const good = (r) => has(r.why) && ((r.took === "y" && r.amd === "y") || has(r.exc)), prot = rows.filter((r) => r.kind === "p" && r.side === wantP && r.st !== "Taken");
    const P = prot.find(good) || prot[0], U = rows.filter((r) => r.kind === "u" && r.side === wantU && r.st !== "Taken").sort((a, b) => has(b.why) - has(a.why))[0];
    if (L && L !== "none") {
      add(!!P, P ? `Protected ${wantP} to leave: ${px(P.p)}` : `No protected ${wantP} recorded behind the trade`);
      if (P) add(good(P), good(P) ? "Protected label defended" : has(P.why) ? "Protected label misses one of its two conditions, and no exception is written" : "Say why that structure is protected");
      add(!!U, U ? `Unprotected ${wantU} to target: ${px(U.p)}` : `No unprotected ${wantU} recorded in front of the trade`);
      if (U) add(has(U.why), has(U.why) ? "Unprotected label defended" : "Say why that structure is unprotected");
    }
    add(has(s.obj), has(s.obj) ? "Liquidity objective named" : "Name the liquidity objective");
    add(has(s.del), has(s.del) ? "Directional delivery described" : "Describe the directional delivery");
    add(has(s.inv), has(s.inv) ? "Invalidation written" : "Write the invalidation");
    [["away", "Away from protected structure"], ["tow", "Towards unprotected structure"]].forEach(([k, t]) => add(s[k] === "y" && has(s[k + "W"]), s[k] === "y" ? (has(s[k + "W"]) ? t : t + ": explain it") : t + (s[k] ? ": not a clear yes" : ": not answered")));
    const ref = n(s.ref), op = n(s.objP);
    if (L && L !== "none" && ref != null) {
      const m = L === "long" ? 1 : -1;
      if (P && n(P.p) != null) add((ref - P.p) * m > 0, (ref - P.p) * m > 0 ? "Prices agree: protected structure is behind the entry" : "Prices disagree: that entry is on the wrong side of protected structure");
      const T = op ?? n(U?.p); if (T != null) add((T - ref) * m > 0, (T - ref) * m > 0 ? "Prices agree: the objective is in front of the entry" : "Prices disagree: the objective is behind the entry");
    }
    return { ok: out.every((r) => r.ok), started: rows.length > 0 || Object.keys(s).length > 0, out, dir: L, P, U };
  }

  function smtOf(r) {
    const [a, b, c, e] = [r.nq1, r.nq2, r.es1, r.es2].map(n); if ([a, b, c, e].includes(null) || !r.side) return null;
    const nq = r.side === "low" ? b < a : b > a, es = r.side === "low" ? e < c : e > c, k = r.kind || "SMT", w = r.side === "low" ? "lower low" : "higher high";
    if (nq === es) return { ok: false, t: nq ? `No ${k}: both made a ${w}` : `No ${k}: neither made a ${w}` };
    return { ok: true, name: `${r.side === "low" ? "Bullish" : "Bearish"} ${k}`, t: `${r.side === "low" ? "Bullish" : "Bearish"} ${k}: ${nq ? "NQ" : "ES"} made the ${w}, ${nq ? "ES" : "NQ"} did not` };
  }
  function rbosOf(r) {
    const s = n(r.swing), c = n(r.close); if (s == null || c == null || !r.dir) return null;
    const beyond = r.dir === "long" ? c > s : c < s;
    if (!beyond) return { c: "loss", t: "No close beyond the swing. That is a wick or a sweep, not a break." };
    if (r.swept === "y" && r.disp === "y" && r.matter === "y") return { c: "win", t: "Closed beyond a swing that mattered, after a sweep, with displacement." };
    return { c: "warn", t: "Closed beyond the swing, but weak: " + [["swept", "no sweep first"], ["disp", "no displacement"], ["matter", "the swing isn't clearly important"]].filter(([k]) => r[k] !== "y").map((z) => z[1]).join(", ") + "." };
  }

  // ------------------------------------------------------------------ setups: maths, grade, limits
  function calc(t) {
    const e = n(t.entry), s = n(t.stop), g = n(t.target), q = n(t.qty), pv = PV[t.inst], m = t.dir === "short" ? -1 : 1, o = {};
    if (e != null && s != null && e !== s) { o.stopPts = Math.abs(e - s); o.sideOk = (e - s) * m > 0; if (g != null) { o.rr = ((g - e) * m) / o.stopPts; } if (pv && q) o.risk = o.stopPts * pv * q; }
    const x1 = n(t.exit);
    if (n(t.rMan) != null) o.r = n(t.rMan); else if (x1 != null && o.stopPts) o.r = ((x1 - e) * m) / o.stopPts;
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
    const R = DB.risk, t = logOf(date).filter((z) => TAKEN.includes(z.status)), cl = t.filter((z) => z.status === "closed").map((z) => ({ z, c: calc(z) })), out = [];
    const pnl = cl.reduce((s, z) => s + (z.c.pnl || 0), 0); let run = 0; for (const z of cl) { const v = z.c.pnl ?? z.c.r; if (v < 0) run++; else if (v > 0) run = 0; }
    if (n(R.maxTrades) != null && t.length >= +R.maxTrades) out.push(`Maximum trades reached: ${t.length} of ${R.maxTrades}`);
    if (n(R.maxDay) != null && pnl <= -Math.abs(+R.maxDay)) out.push(`Daily loss limit reached: ${moneyTxt(pnl, 0)}`);
    if (n(R.maxStreak) != null && run >= +R.maxStreak) out.push(`${run} losses in a row`);
    const e = NQ.et(); if (has(R.cutoff) && date === today() && e.key === date) { const [h, m] = R.cutoff.split(":"); if (e.sec >= h * 3600 + m * 60) out.push(`Past the daily cut-off, ${NQ.hm(h * 3600 + m * 60)} ET`); }
    return { out, taken: t.length, pnl, run, unknown: cl.filter((z) => z.c.pnl == null).length };
  }
  const RISK_F = ["account", "perTrade", "maxDay", "maxTrades", "maxStreak", "stopRule", "invRule", "sizeRule", "cutoff", "maxExp"];
  const riskSet = () => RISK_F.filter((k) => has(DB.risk[k])).length;

  function finalV(d = D()) {
    const f = d.fin || {}, st = structure(d), lim = limits(), chk = (d.mode === "B" ? C.CHECK_B : d.mode === "A" ? C.CHECK_A : null), out = [];
    C.FINAL.forEach(([k, q]) => { if (f[k] !== "y") out.push(f[k] ? `${q} ${f[k] === "n" ? "No." : "Unclear."}` : `Not answered: ${q}`); });
    if (!st.ok) out.unshift("Structure isn't fully defended on the Plan page");
    if (!chk) out.push("Choose limit or market"); else { const o = chk.filter(([k]) => !d["ck" + d.mode]?.[k]).length; if (o) out.push(`${o} execution item${o > 1 ? "s" : ""} open`); }
    lim.out.forEach((z) => out.unshift(z));
    return { ok: !out.length, out, answered: C.FINAL.filter(([k]) => f[k]).length };
  }
  function stageDone(k, d = D()) { if (k === "exec") { const c = d.mode === "B" ? C.CHECK_B : d.mode === "A" ? C.CHECK_A : null; return c ? [c.filter(([i]) => d["ck" + d.mode]?.[i]).length, c.length] : [0, 1]; } if (k === "final") return [C.FINAL.filter(([i]) => d.fin?.[i] === "y").length, C.FINAL.length]; const s = C.STAGES.find((z) => z.k === k); return [s.items.filter(([i]) => d.ck?.[k]?.[i]).length, s.items.length]; }
  const ALLST = [...C.STAGES.map((s) => [s.k, s.n]), ["exec", "EXECUTION"], ["final", "FINAL DECISION"]];
  function adherence(d) { const q = C.REVIEW.filter((r) => r[2]), a = q.map((r) => [d?.rv?.[r[0]], r[2]]).filter(([v]) => v === "y" || v === "n"); return a.length ? a.filter(([v, w]) => (w > 0 ? v === "y" : v === "n")).length / a.length : null; }

  // ------------------------------------------------------------------ live (computed) fragments
  function nowQ() { const e = NQ.et(), m = NQ.market(e), q = NQ.CY.map((c) => [c[1], NQ.quarter(e.since, c)]), w = NQ.windows(e); return { e, m, q, w, now: w.find((z) => z.now), next: w.find((z) => !z.past && !z.now) }; }
  const LADC = { mnsr: "acc", "355": "acc", fp: "acc", open: "", vp: "info", ote: "info", ob: "win", p: "loss", u: "warn", ref: "ink", tgt: "warn" };
  const LIVE = {
    clock() {
      const z = nowQ(); if (!z.m.open) return `<div class="fw-now"><b>Market closed</b><span>${esc(z.m.why)}</span></div>`;
      return `<div class="fw-now">${z.q.slice(0, 3).map(([l, q]) => `<div><span>${l}</span><b>Q${q.q + 1}</b><small>${NQ.dur(q.left)} left</small></div>`).join("")}<div class="${z.now ? "hot" : ""}"><span>${z.now ? "Aligned window" : "Next aligned window"}</span><b>${z.now ? "Q" + z.now.q + " now" : z.next ? NQ.hm(NQ.clockAt(z.next.start)) : "None left"}</b><small>${z.now ? "ends in " + NQ.dur(z.now.end - z.e.since) : z.next ? "in " + NQ.dur(z.next.start - z.e.since) : "for this trading day"}</small></div></div>`;
    },
    five() {
      const d = D(), z = nowQ(), ob = liveObs(d)[0], s = structure(d), row = (k, q, a, ok, go) => `<a class="fw-5 ${ok ? "ok" : ""}" href="#framework/${go}"><i>${k}</i><div><span>${q}</span><b>${a}</b></div></a>`;
      return row("WHEN", "When should I be looking?", has(d.win) ? esc(d.win) : z.m.open && z.next ? `No window written. Next aligned: ${NQ.hm(NQ.clockAt(z.next.start))} ET` : "Write today's windows", has(d.win), "plan") +
        row("WHERE", "Where is my best order block or price level?", ob ? `${esc(obName(ob.o))} · ${ob.c.k}` : "No order block recorded", ob?.c.rank >= 3, "blocks") +
        row("WHY", "Why should price move towards my objective?", has(d.nar?.sum) ? esc(d.nar.sum.trim().replace(/[.\s]+$/, "")) + "." + (has(d.st?.obj) ? ` Objective: ${esc(d.st.obj)}.` : "") : "Write the narrative in one sentence", has(d.nar?.sum) && has(d.st?.obj), "plan") +
        row("IS IT", "Away from protected, towards unprotected?", s.ok ? "Yes, and every label is defended" : s.started ? `Not yet: ${s.out.filter((r) => !r.ok).length} open. NO TRADE` : "Not analysed. NO TRADE", s.ok, "plan") +
        row("SHOULD I", "Anticipate with a limit, or wait with a market order?", d.mode === "A" ? "Limit: the block is qualified, the order waits" : d.mode === "B" ? "Market: level, reaction, RBOS, then entry" : "Not decided", !!d.mode, "checklist");
    },
    verdict() {
      const s = structure(); if (!s.started) return `<div class="fw-v"><b>NO TRADE</b><span>Nothing is analysed yet. That is the default until the structure is defended.</span></div>`;
      return `<div class="fw-v ${s.ok ? "go" : "stop"}"><b>${s.ok ? dirName(s.dir).toUpperCase() + " IS DEFENDED" : "NO TRADE"}</b><span>${s.ok ? "Away from protected, towards unprotected. This permits a setup. It isn't an entry." : "Unclear structure is a decision: stand aside until these are answered."}</span></div><ul class="fw-why">${s.out.map((r) => `<li class="${r.ok ? "y" : "n"}">${esc(r.t)}</li>`).join("")}</ul>`;
    },
    ladder() {
      const d = D(), o = levels(d).map((l) => ({ ...l })), ref = n(d.st?.ref);
      (d.obs || []).filter((b) => b.st !== "Invalidated").forEach((b) => { const a = n(b.top), c = n(b.bot); if (a != null && c != null) o.push({ name: (b.tf || "") + " order block", lo: Math.min(a, c), hi: Math.max(a, c), kind: "ob" }); });
      (d.str || []).forEach((r) => n(r.p) != null && o.push({ name: `${r.kind === "p" ? "Protected" : "Unprotected"} ${r.side || ""}`, lo: +r.p, hi: +r.p, kind: r.kind }));
      if (n(d.st?.objP) != null) o.push({ name: "Objective", lo: +d.st.objP, hi: +d.st.objP, kind: "tgt" });
      if (!o.length) return `<p class="mut">Type a price anywhere on this page and it appears here in order, highest first.</p>`;
      if (ref != null) o.push({ name: "Reference price", lo: ref, hi: ref, kind: "ref" });
      return `<div class="fw-lad">${o.sort((a, b) => b.hi - a.hi || b.lo - a.lo).map((l) => `<div class="k-${l.kind}"><span class="num">${px(l.lo)}${l.hi !== l.lo ? "–" + px(l.hi) : ""}</span><b>${esc(l.name)}</b><em class="num">${ref != null && l.kind !== "ref" ? (l.lo <= ref && l.hi >= ref ? "at price" : ((l.lo > ref ? l.lo : l.hi) - ref > 0 ? "+" : "−") + px(Math.abs((l.lo > ref ? l.lo : l.hi) - ref))) : ""}</em></div>`).join("")}</div>`;
    },
    vpos(k) { const v = D().vp?.[k] || {}, p = n(D().st?.ref), h = n(v.vah), l = n(v.val), c = n(v.poc); if (p == null) return "Add a reference price under Structure to see where it sits."; if (h == null || l == null) return "Needs VAH and VAL."; if (h <= l) return "VAH must be above VAL."; return `Computed: ${p > h ? "above value" : p < l ? "below value" : "inside value"}${c != null ? `, ${p > c ? "above" : p < c ? "below" : "at"} POC` : ""}`; },
    obc(id) { const o = (D().obs || []).find((z) => z.id === id); if (!o) return ""; const c = obClass(o), f = conf(o); return `<div class="row" style="gap:8px">${tag(c.k, c.c)}<span class="mut" style="font-size:13px">${esc(c.why)}</span></div><div class="fw-conf"><span class="mut">Inside this block (computed):</span> ${f.length ? f.map((l) => tag(esc(l.name) + " " + px(l.lo))).join(" ") : `<span class="dim">${n(o.top) == null || n(o.bot) == null ? "add both boundaries" : "none of today's levels"}</span>`}</div>`; },
    ote(id) { const z = oteOf((D().ote || []).find((q) => q.id === id) || {}); return z ? `<div class="chips">${z.lv.map(([k, v]) => tag(`${k} · ${px(v)}`, k >= 0.62 ? "acc" : "")).join("")}</div>` : `<span class="dim">Needs a direction, the leg low and the leg high.</span>`; },
    smt(id) { const s = smtOf((D().smt || []).find((q) => q.id === id) || {}); return s ? tag(s.t, s.ok ? "win" : "") : `<span class="dim">Type all four swing prices to compute it.</span>`; },
    rb(id) { const s = rbosOf((D().rb || []).find((q) => q.id === id) || {}); return s ? `<span class="${s.c === "win" ? "win" : s.c === "loss" ? "loss" : ""}" style="${s.c === "warn" ? "color:var(--warn)" : ""}">${s.t}</span>` : `<span class="dim">Needs a direction, the swing and the close.</span>`; },
    fact(k) {
      const d = D(), c = (a, w) => (a ? `${a} ${w}${a > 1 ? "s" : ""} recorded` : "nothing recorded yet"), v = (q) => { const y = d.vp?.[q] || {}; const m = ["poc", "vah", "val"].filter((f) => n(y[f]) != null).length; return m ? `${m} of 3 prices` : "nothing recorded yet"; }, L = d.lv || {}, lv = (a) => { const m = a.filter((q) => n(L[q]?.p) != null).length; return m ? `${m} of ${a.length} typed` : "on your chart, not typed here"; };
      return ({ win: () => (has(d.win) ? esc(d.win) : "not written"), when: () => (has(d.stopAt) ? "stop at " + esc(d.stopAt) : "no stop time written"), ssmt: () => c((d.smt || []).length, "comparison"), pw: () => v("pw"), on: () => v("on"), rth: () => v("rth"), acc: () => (VPS.some(([q]) => has(d.vp?.[q]?.st)) ? VPS.filter(([q]) => has(d.vp?.[q]?.st)).map(([q, t]) => `${t}: ${d.vp[q].st}`).join(" · ") : "not decided"), mnsr: () => c((d.mnsr || []).length, "level"), "355": () => lv(["h355", "l355"]), fp930: () => lv(["g930", "w930"]), fp10: () => lv(["g10", "w10"]), fp: () => lv(["g930", "w930", "g10", "w10"]),
        prot: () => c((d.str || []).filter((r) => r.kind === "p").length, "protected point"), unprot: () => c((d.str || []).filter((r) => r.kind === "u").length, "unprotected point"), obj: () => esc(d.st?.obj || "not named"), bull: () => (has(d.sc?.bull) ? "written" : "not written"), bear: () => (has(d.sc?.bear) ? "written" : "not written"), dir: () => (structure(d).ok ? dirName(d.st.dir) + " is defended" : "NO TRADE until defended"),
        ob: () => c((d.obs || []).length, "order block"), edge: () => { const a = d.obs || [], m = a.filter((o) => n(o.top) != null && n(o.bot) != null).length; return a.length ? `${m} of ${a.length} have both prices` : "nothing recorded yet"; }, ote: () => c((d.ote || []).length, "leg"), smt: () => c((d.smt || []).length, "comparison"), rbos: () => c((d.rb || []).length, "break"), inv: () => (has(d.st?.inv) ? esc(d.st.inv) : "not written") }[k] || (() => ""))();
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

  V.command = () => {
    const u = undef(), d = D();
    return `<section class="card glow fw-hero"><div class="fw-mantra">${C.MANTRA.split(". ").map((s) => `<span>${s.replace(/\.$/, "")}.</span>`).join("")}</div>
      <div class="fw-pre"><div class="kicker">Before the session</div><p>${esc(DB.year.statement || C.STATEMENT)}</p>${tick("day.pre", "I have read this and I mean it today")}</div></section>
      ${u.length ? `<div class="banner mt"><b>${u.length} definition${u.length > 1 ? "s are" : " is"} waiting for you:</b> ${u.map((z) => z.t).join(", ")}. The page won't guess them. <a href="#framework/definitions">Settle definitions</a></div>` : ""}
      <div class="fw-2 mt"><div class="grid">${card("Five questions before every trade", live("five"), "fw-five", "answered from today's plan")}${card("The hierarchy: one job each", `<ol class="fw-stack">${C.STACK.map(([k, t, j, q, nv]) => `<li><b>${j}</b><div><strong>${t}</strong><span>${q}</span></div><em>${nv}</em></li>`).join("")}</ol>`)}</div>
        <div class="grid">${card("When: Quarterly Theory clock", live("clock") + `<a class="btn sm" href="#cycles" style="margin-top:12px">Open Cycles</a>`, "", "live, New York time")}
        ${card("Today against my limits", live("limits"))}
        ${card("Checklist", ALLST.map(([k, t]) => `<a class="fw-st" href="#framework/checklist"><span>${t}</span><span class="fw-pg" data-live="prog:${k}">${LIVE.prog(k)}</span></a>`).join(""))}</div></div>
      ${card("Mindset", `<div class="fw-prin">${C.PRINCIPLES.map((p) => `<p>${p}</p>`).join("")}</div><p class="mut">I don't need to trade every session or catch every move.</p>${lab("My pre-session statement", `<textarea rows="4" data-b="year.statement" placeholder="${esc(C.STATEMENT)}">${esc(DB.year.statement || "")}</textarea>`)}`, "mt")}`;
  };

  const lvRow = (k, t, range) => `<div class="fw-lv"><b>${t}</b><input type="number" step="any" data-b="day.lv.${k}.p" data-n value="${esc(get(`day.lv.${k}.p`) ?? "")}" placeholder="${range ? "Low" : "Price"}" aria-label="${t} price">${range ? `<input type="number" step="any" data-b="day.lv.${k}.p2" data-n value="${esc(get(`day.lv.${k}.p2`) ?? "")}" placeholder="High" aria-label="${t} high">` : "<i></i>"}<select data-b="day.lv.${k}.st" aria-label="${t} status">${LVST.map((o) => `<option ${(get(`day.lv.${k}.st`) || "Untouched") === o ? "selected" : ""}>${o}</option>`).join("")}</select><input type="text" data-b="day.lv.${k}.n" value="${esc(get(`day.lv.${k}.n`) ?? "")}" placeholder="How does it fit?" aria-label="${t} note"></div>`;
  V.plan = () => {
    const d = D(), s = d.st || {};
    const str = (kind) => (d.str || []).filter((r) => r.kind === kind).map((r) => { const p = `day.str.#${r.id}.`; return `<div class="fw-item ${kind}"><div class="fw-ih"><b>${kind === "p" ? "Protected" : "Unprotected"}</b>${x("del", "str:" + r.id)}</div><div class="fw-g4">${sel(p + "side", "Side", [["high", "High"], ["low", "Low"]])}${num(p + "p", "Price")}${sel(p + "tf", "Timeframe", TFS)}${sel(p + "st", "Status", ["Intact", "Taken"])}</div>
        ${kind === "p" ? `${triRow(p + "took", "Did it take out structure and induce a high or low?")}${triRow(p + "amd", "Was it created in the manipulation of a valid AMD cycle?")}${area(p + "why", "Why is it protected? (required)", "What did it sweep, and which cycle was it part of?")}${txt(p + "exc", "Exception, only if a condition fails", "Example: higher-timeframe manipulation into a 30m order block")}` : area(p + "why", "Why is it unprotected? (required)", "Example: made in distribution, swept nothing, tapped no higher-timeframe POI")}</div>`; }).join("") || `<p class="mut">None recorded.</p>`;
    return `<nav class="fw-jump">${[["t", "Time"], ["c", "Context"], ["l", "Levels"], ["n", "Narrative"], ["s", "Structure"], ["x", "Scenarios"]].map(([a, b]) => `<button type="button" data-act="jump" data-arg="p-${a}">${b}</button>`).join("")}${act("carry", "Bring forward open levels from the last plan", "", "sm ghost")}</nav>
    <div class="fw-2"><div class="grid">
      ${card(`Time ${tag("Clock is live", "info")}`, live("clock") + `<div class="grid g2 mt" style="gap:0 14px">${txt("day.win", "My trading windows (ET)", "Example: 9:50 to 10:10, 10:50 to 11:10")}${txt("day.stopAt", "I stop looking at", "Example: 11:30 ET")}</div>${area("day.qt", "Quarterly Theory read", "Which quarter should manipulate, and which should deliver?")}`, "", `<span id="p-t"></span>`)}
      ${card(`Context: volume profiles ${tag("You enter")}`, VPS.map(([k, t]) => { const p = `day.vp.${k}.`; return `<div class="fw-item"><div class="fw-ih"><b>${t}</b><small data-live="vpos:${k}">${LIVE.vpos(k)}</small></div><div class="fw-g5">${num(p + "vah", "VAH")}${num(p + "poc", "POC")}${num(p + "val", "VAL")}${num(p + "hvn", "HVN")}${num(p + "lvn", "LVN")}</div><div class="grid g2" style="gap:0 14px">${sel(p + "st", "Auction", ["Accepting value", "Rejecting value high", "Rejecting value low", "Accepting higher", "Accepting lower", "Unclear"])}${sel(p + "bal", "State", ["Balance", "Imbalance up", "Imbalance down", "Unclear"])}</div>${txt(p + "n", "What it tells me", "Context only. It isn't an entry.")}</div>`; }).join("") + area("day.amt", "AMT in one sentence", "Where is value, and is price accepting or rejecting it?"), "", `<span id="p-c"></span>`)}
      ${card(`1. MNSR levels ${tag("Most important level", "acc")}`, `${DB.defs.mnsr?.ok ? `<p class="mut" style="margin-top:0">${esc(DB.defs.mnsr.txt || "")}</p>` : `<div class="banner"><b>MNSR isn't defined yet.</b> You can still record the levels you mark. <a href="#framework/definitions">Define it</a></div>`}${(d.mnsr || []).map((m) => { const p = `day.mnsr.#${m.id}.`; return `<div class="fw-item"><div class="fw-ih"><b>MNSR</b>${x("del", "mnsr:" + m.id)}</div><div class="fw-g5">${num(p + "p", "Price")}${num(p + "p2", "To (if a zone)")}${sel(p + "tf", "Timeframe", TFS)}${sel(p + "side", "Acts as", ["Support", "Resistance"])}${sel(p + "st", "Status", LVST)}</div><div class="grid g2" style="gap:0 14px">${txt(p + "rel", "Why it matters today")}${sel(p + "ob", "Order block it supports", (d.obs || []).map((o) => [o.id, obName(o)]))}${txt(p + "smt", "SMT / SSMT here")}${txt(p + "rx", "Reaction seen")}</div></div>`; }).join("")}${act("add", "Add MNSR level", "mnsr")}`, "", `<span id="p-l"></span>`)}
      ${card(`2. ${p355()} highs and lows, 9:30 FP, 10:00 FP ${tag("You enter")}`, `<p class="mut" style="margin-top:0">Typed from your chart. The indicator we built draws the 3:55 PM candle and the time opens. It doesn't draw the two FPs yet.</p><div class="fw-lvs">${KEYLV().map(([k, t, r]) => lvRow(k, t, r)).join("")}</div>`)}
      ${card("3. Key time opens", `<p class="mut" style="margin-top:0">They tell you which side of a session's starting price you are on. They carry a limit only when they line up with a POI.</p><details ${OPENS.some(([k]) => has(d.lv?.[k]?.p)) ? "open" : ""}><summary>Daily, weekly, monthly, yearly, 8pm, 10pm, midnight, 8:30, 9:30, 10:00</summary><div class="fw-lvs">${OPENS.map(([k, t]) => lvRow(k, t)).join("")}</div></details>`)}
      ${card("LITxAMD narrative", `<div class="grid g2" style="gap:0 14px">${area("day.nar.htf", "Higher timeframe", "Which phase is the 4H, daily or weekly in?")}${area("day.nar.acc", "Accumulation", "Where did retail get invited in?")}${area("day.nar.ind", "Inducement", "Whose stops are resting, and where?")}${area("day.nar.man", "Manipulation", "What was swept, into which POI?")}${area("day.nar.dis", "Displacement and distribution", "Which leg shows the real move?")}${area("day.nar.fvg", "Order block and FVG left behind", "What did displacement leave?")}</div>${triRow("day.nar.valid", "Was one side purged, so this is a valid AMD cycle?")}${triRow("day.nar.align", "Does the lower-timeframe distribution agree with the higher timeframe?")}${area("day.nar.sum", "Narrative in one sentence", "Price should go to … because …")}`, "", `<span id="p-n"></span>`)}
    </div><div class="grid fw-side">
      ${card("Price map", live("ladder"), "", "computed, from your prices")}
      ${card("Structure verdict", live("verdict"), "glow")}
    </div></div>
    ${card(`Structure ${tag("Most important rule", "acc")}`, `<p class="fw-rule">Trade <b class="loss">away</b> from protected structure and <b class="win">towards</b> unprotected structure.</p>${schematic()}
      <div class="fw-2e mt"><div><h4>Protected: what I am leaving</h4>${str("p")}${act("addStr", "Add protected high or low", "p")}</div><div><h4>Unprotected: what I am going to</h4>${str("u")}${act("addStr", "Add unprotected high or low", "u")}</div></div>
      <div class="fw-g4 mt">${sel("day.st.dir", "Direction", [["long", "Long"], ["short", "Short"], ["none", "Unclear"]])}${num("day.st.ref", "Reference price (entry or current)")}${num("day.st.objP", "Objective price")}${txt("day.st.obj", "Liquidity objective", "Example: unprotected NY AM low")}</div>
      <div class="grid g2" style="gap:0 14px">${area("day.st.del", "Directional delivery", "Internal to external, or external to internal? What shows it?")}${area("day.st.inv", "Structural invalidation", "What proves the idea wrong?")}</div>
      ${triRow("day.st.away", "Does price move AWAY from protected structure?")}${txt("day.st.awayW", "Because")}${triRow("day.st.tow", "Does price move TOWARDS unprotected structure?")}${txt("day.st.towW", "Because")}`, "mt", `<span id="p-s"></span>`)}
    ${card("Scenarios", `<div class="grid g2" style="gap:0 14px">${area("day.sc.bull", "Bullish scenario", "If price … then I look for longs from … to …", 4)}${area("day.sc.bear", "Bearish scenario", "If price … then I look for shorts from … to …", 4)}</div><p class="mut" style="margin:0">Your notes allow both on the same day: it depends on whether price travels internal to external or external to internal.</p>`, "mt", `<span id="p-x"></span>`)}`;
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

  V.blocks = () => {
    const d = D();
    return `<div class="fw-2"><div class="grid">${card("Order blocks: primary trading locations", `<p class="mut" style="margin-top:0">Levels help choose the price. The block has to earn its place through the narrative and the objective. A block full of levels and no narrative is not a trade.</p>
      ${(d.obs || []).map((o) => { const p = `day.obs.#${o.id}.`; return `<div class="fw-item ob"><div class="fw-ih"><b>${esc(obName(o))}</b><button type="button" class="btn sm ghost" data-act="star" data-arg="${o.id}">${o.star ? "★ Best location" : "☆ Mark as best"}</button>${act("fromOb", "Make a setup", o.id)}${x("del", "obs:" + o.id)}</div>
        <div class="fw-g5">${sel(p + "tf", "Timeframe", TFS)}${sel(p + "dir", "Direction", [["long", "Bullish"], ["short", "Bearish"]])}${num(p + "top", "Top")}${num(p + "bot", "Bottom")}${sel(p + "st", "Status", ["Fresh", "Tapped", "Used", "Invalidated"])}</div>
        ${triRow(p + "swept", "Did this block sweep liquidity (inducement POI)?")}${triRow(p + "disp", "Did displacement leave it, with a gap?")}${triRow(p + "narr", "Does it fit the LITxAMD narrative?")}${triRow(p + "side", "Does it trade away from protected structure?")}
        <div class="grid g2" style="gap:0 14px">${txt(p + "obj", "Objective it should deliver to")}${txt(p + "inv", "What invalidates it")}${txt(p + "in", "What it swept")}${txt(p + "n", "Note")}</div><div data-live="obc:${o.id}">${LIVE.obc(o.id)}</div></div>`; }).join("") || `<p class="mut">No order blocks for this day yet.</p>`}
      <div class="row">${act("add", "Add order block", "obs", "primary sm")}<label class="row" style="gap:8px;font-size:13px;color:var(--mut)">Count a level as inside when it is within <input type="number" step="any" min="0" data-b="day.tol" data-n value="${esc(d.tol ?? "")}" placeholder="0" style="width:80px"> points</label></div>`)}
      ${card(`OTE ${tag("Computed from your leg", "info")}`, `${(d.ote || []).map((o) => { const p = `day.ote.#${o.id}.`; return `<div class="fw-item"><div class="fw-ih"><b>Leg</b>${x("del", "ote:" + o.id)}</div><div class="fw-g4">${sel(p + "dir", "Looking for", [["long", "Long"], ["short", "Short"]])}${num(p + "lo", "Leg low")}${num(p + "hi", "Leg high")}${sel(p + "tf", "Timeframe", TFS)}</div><div data-live="ote:${o.id}">${LIVE.ote(o.id)}</div>${txt(p + "n", "Aligned with", "Order block, MNSR, 3:55, FP, SMT, protected structure")}</div>`; }).join("")}${act("add", "Add OTE leg", "ote")}`)}
      ${card(`SMT and SSMT, NQ against ES ${tag("Computed from your swings", "info")}`, `${(d.smt || []).map((o) => { const p = `day.smt.#${o.id}.`; return `<div class="fw-item"><div class="fw-ih"><b>Comparison</b>${x("del", "smt:" + o.id)}</div><div class="fw-g4">${sel(p + "kind", "Type", [["SMT", "SMT: two nearby swings"], ["SSMT", "SSMT: two consecutive quarters"]])}${sel(p + "side", "Compare the", [["low", "Lows"], ["high", "Highs"]])}${sel(p + "tf", "Timeframe", TFS)}${txt(p + "when", "Swings or quarters", "Example: Q2 to Q3")}</div><div class="fw-g4">${num(p + "nq1", "NQ earlier")}${num(p + "nq2", "NQ later")}${num(p + "es1", "ES earlier")}${num(p + "es2", "ES later")}</div><div data-live="smt:${o.id}">${LIVE.smt(o.id)}</div><div class="grid g2" style="gap:0 14px;margin-top:12px">${txt(p + "at", "At which order block or level?")}${txt(p + "n", "Does it support the protected structure?")}</div></div>`; }).join("")}${act("add", "Add comparison", "smt")}`)}
      ${card(`RBOS ${DB.defs.rbos?.ok ? tag("Defined", "win") : tag("Needs your definition", "warn")}`, `${DB.defs.rbos?.ok ? `<p class="mut" style="margin-top:0">${esc(DB.defs.rbos.txt || "")}</p>` : `<div class="banner"><b>RBOS isn't defined yet.</b> The check below uses only the common base rule, a close beyond a swing. <a href="#framework/definitions">Define it</a></div>`}${(d.rb || []).map((o) => { const p = `day.rb.#${o.id}.`; return `<div class="fw-item"><div class="fw-ih"><b>Break</b>${x("del", "rb:" + o.id)}</div><div class="fw-g5">${sel(p + "dir", "Direction", [["long", "Up"], ["short", "Down"]])}${num(p + "swing", "Swing broken")}${num(p + "close", "Close price")}${sel(p + "tf", "Timeframe", TFS)}${sel(p + "when", "Timing", ["Before limit entry", "After limit fill", "Before market entry"])}</div>${triRow(p + "swept", "Was liquidity swept first?")}${triRow(p + "disp", "Did it break with displacement?")}${triRow(p + "matter", "Did that swing matter to the narrative?")}<div data-live="rb:${o.id}">${LIVE.rb(o.id)}</div>${txt(p + "n", "Which level or order block did it come from?")}</div>`; }).join("")}${act("add", "Add break", "rb")}`)}</div>
      <div class="grid fw-side">${card("Price map", live("ladder"), "", "computed")}${card("Structure verdict", live("verdict"), "glow")}</div></div>`;
  };

  V.checklist = () => {
    const d = D(), m = d.mode;
    const head = (i, k, t, q) => `<div class="fw-sh"><i>${i}</i><div><b>${t}</b><span>${q}</span></div><span class="fw-pg" data-live="prog:${k}">${LIVE.prog(k)}</span></div>`;
    return `<div class="fw-2"><div class="grid">${C.STAGES.map((s, i) => `<section class="card">${head(i + 1, s.k, s.n, s.q)}${s.items.map(([k, t]) => tick(`day.ck.${s.k}.${k}`, t, k === "qt" || k === "mark" ? "" : "fact:" + k)).join("")}<a class="btn sm ghost" href="#framework/${s.go}">${s.go === "plan" ? "Open the plan" : "Open order blocks"}</a></section>`).join("")}
      <section class="card">${head(6, "exec", "EXECUTION", "Anticipate, or observe?")}<div class="seg">${[["A", "Limit order"], ["B", "Market order"]].map(([k, t]) => `<button type="button" data-act="mode" data-arg="${k}" class="${m === k ? "on" : ""}">${t}</button>`).join("")}</div><p class="mut">${m === "A" ? "Anticipated reaction. The block is qualified before price arrives. RBOS is read in the structure that built it, so you don't wait for a new one." : m === "B" ? "Observed reaction. Price has reached the level and you have seen what it did. RBOS comes after the reaction and before the order." : "Choose one before you go on. The two are never mixed in one trade."}</p>${m ? (m === "A" ? C.CHECK_A : C.CHECK_B).map(([k, t]) => tick(`day.ck${m}.${k}`, t)).join("") : ""}</section>
      <section class="card">${head(7, "final", "FINAL DECISION", "If anything is unclear: no trade")}${C.FINAL.map(([k, t]) => triRow(`day.fin.${k}`, t)).join("")}</section></div>
      <div class="grid fw-side">${card("Verdict", live("final") + act("newSetup", "Record this setup", "", "primary"), "glow")}${card("Limits", live("limits"))}</div></div>`;
  };

  // ------------------------------------------------------------------ setups (opportunities, taken or not)
  const stName = (s) => (ST.find((z) => z[0] === s) || ["", "Idea"])[1];
  const setupRow = (t) => { const c = calc(t), g = grade(t); return `<tr class="row" data-act="open" data-arg="${t.id}"><td>${esc(fmtDate(t.date, { month: "short", day: "numeric" }))}<br><small class="mut">${esc(t.time || "")}</small></td><td><b>${esc(t.inst || "—")}</b> ${dirName(t.dir)}<br><small class="mut">${t.model === "A" ? "Limit" : t.model === "B" ? "Market" : "No model"} · ${esc(t.acct || "")}</small></td><td>${tag(g.k, g.c)}</td><td>${stName(t.status)}</td><td class="r num">${c.rr != null ? c.rr.toFixed(1) : "—"}</td><td class="r num ${c.r > 0 ? "win" : c.r < 0 ? "loss" : ""}">${TAKEN.includes(t.status) ? r1(c.r) : "—"}</td></tr>`; };
  V.setups = () => {
    const all = DB.log.filter((t) => !t.del).sort((a, b) => (a.date + (a.time || "") + a.id < b.date + (b.time || "") + b.id ? 1 : -1)), show = UI.allLog ? all : all.slice(0, 40);
    const model = (m) => `<section class="card fw-model"><div class="between"><h3 style="margin:0">${m.name}</h3>${tag(m.tag, m === C.MODEL_A ? "info" : "warn")}</div><p class="mut">${m.sub}</p><ol>${m.steps.map((s) => `<li>${s}</li>`).join("")}</ol></section>`;
    return `<div class="row" style="margin-bottom:14px">${act("newSetup", "Record a setup", "", "primary")}<span class="mut">Log the ones you pass on and miss too. They are the evidence that waiting works.</span></div>
      ${card("Setups", all.length ? `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th>Day</th><th>Setup</th><th>Grade</th><th>Status</th><th class="r">Plan R:R</th><th class="r">Result</th></tr></thead><tbody>${show.map(setupRow).join("")}</tbody></table></div>${all.length > show.length ? act("allLog", `Show all ${all.length}`) : ""}` : `<p class="mut">Nothing recorded yet. Record a setup, taken or not, and the grade, the maths and the performance page start working.</p>`)}
      <div class="grid g2 mt">${model(C.MODEL_A)}${model(C.MODEL_B)}</div>
      ${card("Anticipated or observed?", `<div class="grid g2"><div><b>Anticipated reaction (limit)</b><p class="mut">I believe price will react because the block, the narrative and the objective are already in place. My evidence is the structure. My cost is that I am sometimes run over, so the stop has to sit beyond the structure that would prove me wrong.</p></div><div><b>Observed reaction (market)</b><p class="mut">I have seen price react. My evidence is the rejection, the NQ/ES comparison and the RBOS. My cost is a later price and a smaller R:R, so if the entry is far from the level, it is gone.</p></div></div><p class="mut" style="margin:0">About 75% limit and 25% market is your estimate of a normal month. It is a description, not a target.</p>`, "mt")}
      ${card("What the grades mean", `<div class="fw-tiers">${C.TIERS.map(([k, c, t]) => `<div>${tag(k, c)}<span>${t}</span></div>`).join("")}</div><p class="mut" style="margin-bottom:0">Gates: narrative, structure identified, towards unprotected, away from protected. The “two supporting items” line is a proposed threshold. Change it only through the 2027 change log.</p>`, "mt")}`;
  };
  function newSetup(ob) {
    const d = D(), st = d.st || {}, e = A.etNow(), pad = A.pad, t = { id: uid(), u: Date.now(), date: UI.date, time: UI.date === today() ? `${pad(e.h)}:${pad(e.mi)}` : "", acct: "Paper", status: "idea", inst: DB.risk.inst || "MNQ", model: d.mode || "", dir: ob?.dir || (st.dir !== "none" ? st.dir : "") || "", crit: {} };
    if (ob) { t.ob = obName(ob); t.obj = ob.obj; t.inv = ob.inv; t.obId = ob.id; } else { const b = liveObs(d)[0]; if (b?.c.rank >= 3) { t.ob = obName(b.o); t.obId = b.o.id; } }
    t.obj ||= st.obj; t.inv ||= st.inv; if (n(st.objP) != null) t.target = +st.objP;
    const sm = (d.smt || []).map(smtOf).filter((z) => z?.ok).map((z) => z.name); if (sm.length) t.smt = [...new Set(sm)];
    DB.log.push(t); persist(); openSetup(t.id);
  }
  function openSetup(id) {
    const t = DB.log.find((z) => z.id === id); if (!t) return; const p = `log.#${id}.`, B = t.model === "B";
    const chipsel = (k, opts) => `<div class="chips fw-pick">${opts.map((o) => `<button type="button" class="chip ${(t[k] || []).includes(o) ? "acc" : ""}" data-act="pick" data-arg="${id}|${k}|${esc(o)}" aria-pressed="${(t[k] || []).includes(o)}">${o}</button>`).join("")}</div>`;
    const imp = (A.TRADES?.db?.trades || []).filter((z) => A.TRADES.tday(z.tIn) === t.date);
    A.openDrawer(`<header><div style="flex:1"><h2>${esc(t.inst || "Setup")} ${dirName(t.dir)}</h2><div class="mut">${esc(fmtDate(t.date, { weekday: "long", month: "long", day: "numeric", year: "numeric" }))} · <span class="fw-saved"></span></div></div><button class="btn sm" data-close>Close</button></header><div class="body fw">
      <div data-live="grade:${id}">${LIVE.grade(id)}</div>
      <div class="fw-g4 mt">${sel(p + "model", "Execution model", [["A", "Limit (Model A)"], ["B", "Market (Model B)"]])}${sel(p + "status", "Status", ST)}${sel(p + "inst", "Contract", Object.keys(PV))}${sel(p + "dir", "Direction", [["long", "Long"], ["short", "Short"]])}${lab("Trading day", `<input type="date" data-b="${p}date" value="${esc(t.date)}">`)}${lab("Time ET", `<input type="time" data-b="${p}time" value="${esc(t.time || "")}">`)}${sel(p + "sess", "Session", SESS)}${sel(p + "acct", "Account", ["Paper", "Eval", "Funded", "Live"])}</div>
      <h4>Prices</h4><div class="fw-g4">${num(p + "entry", "Entry")}${num(p + "stop", "Stop")}${num(p + "target", "Target")}${num(p + "qty", "Contracts")}${num(p + "exit", "Exit")}${num(p + "fees", "Fees $")}${num(p + "net", "Net P&L $ (if known)")}${num(p + "rMan", "Result in R (if known)")}</div>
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
  const FW2 = (e) => { const f = e.fw || {}; return { id: "n" + e.id, src: "Notion", date: e.date, time: "", model: /Limit/.test(f.model || "") ? "A" : /Market/.test(f.model || "") ? "B" : "", acct: { "Paper (framework)": "Paper", Funded: "Funded", Eval: "Eval" }[e.account] || e.account || "", sess: (e.session || [])[0], mnsr: has(f.mnsr) ? "y" : "n", isOb: has(f.ob) || (e.poi || []).includes("Order Block") ? "y" : "n", smt: (f.smt || []).filter((z) => z !== "None"), rbos: f.rbos, away: f.away ? "y" : "n", tow: f.tow ? "y" : "n", grade: e.grade, r: e.rMultiple, pnl: e.pnl }; };
  function results() {
    const ids = new Set(DB.log.map((t) => t.nid).filter(Boolean).map((z) => z.replace(/-/g, "")));
    const mine = DB.log.filter((t) => !t.del && t.status === "closed").map((t) => { const c = calc(t); return { id: t.id, src: "Here", date: t.date, time: t.time || "", model: t.model, acct: t.acct, sess: t.sess, mnsr: t.mnsr, isOb: t.isOb, smt: t.smt || [], rbos: t.rbos, away: t.crit?.away, tow: t.crit?.toward, grade: grade(t).k, r: c.r, pnl: c.pnl }; });
    const nt = (A.RAW.journal || []).filter((e) => e.date && !e.fwPush && !e._csv && e.fw?.model && e.fw.model !== "No trade" && !ids.has(String(e.id).replace(/-/g, ""))).map((e) => FW2(Object.assign({ pnl: typeof e.pnlFormula === "number" ? e.pnlFormula : A.parsePnl(e.title) }, e)));
    return mine.concat(nt).sort((a, b) => (a.date + a.time + a.id < b.date + b.time + b.id ? -1 : 1));
  }
  const isR = (t) => typeof t.r === "number" && isFinite(t.r);
  function stat(all) {
    const t = all.filter(isR), W = t.filter((z) => z.r > 0), L = t.filter((z) => z.r < 0), s = (a) => a.reduce((q, z) => q + z.r, 0); let e = 0, pk = 0, dd = 0; const cv = t.map((z) => { e += z.r; pk = Math.max(pk, e); dd = Math.min(dd, e - pk); return { d: z.date, r: z.r, v: e }; });
    return { n: t.length, noR: all.length - t.length, wr: W.length + L.length ? W.length / (W.length + L.length) : null, exp: t.length ? s(t) / t.length : null, tot: s(t), dd, aw: W.length ? s(W) / W.length : null, al: L.length ? s(L) / L.length : null, pf: L.length ? s(W) / -s(L) : null, cv, w: W.length, l: L.length };
  }
  const FILT = [["model", "Model", [["A", "Limit"], ["B", "Market"]]], ["mnsr", "MNSR", [["y", "MNSR based"], ["n", "Not MNSR"]]], ["isOb", "Order block", [["y", "Order block"], ["n", "No order block"]]], ["smt", "SMT / SSMT", [["y", "With"], ["n", "Without"]]], ["rbos", "RBOS", [["y", "With"], ["n", "Without"]]], ["away", "Away from protected", [["y", "Yes"], ["n", "Not a yes"]]], ["tow", "Targets unprotected", [["y", "Yes"], ["n", "Not a yes"]]], ["sess", "Session", SESS.map((z) => [z, z])], ["acct", "Account", ["Paper", "Eval", "Funded", "Live"].map((z) => [z, z])], ["grade", "Grade", ["A+", "Acceptable", "Low quality", "Invalid", "No trade", "Not graded"].map((z) => [z, z])]];
  const matchF = (t, k, v) => (k === "smt" ? (t.smt.length ? "y" : "n") === v : k === "rbos" ? (t.rbos && t.rbos !== "Not present" ? "y" : "n") === v : ["mnsr", "isOb", "away", "tow"].includes(k) ? (v === "y" ? t[k] === "y" : t[k] !== "y") : t[k] === v);
  function rCurve(cv) {
    if (cv.length < 2) return `<p class="mut">The curve appears after two closed setups with a result in R.</p>`;
    const w = 800, h = 220, v = cv.map((z) => z.v), lo = Math.min(0, ...v), hi = Math.max(0, ...v), sp = hi - lo || 1, X = (i) => 46 + (i / (cv.length - 1)) * (w - 60), Y = (q) => 12 + (1 - (q - lo) / sp) * (h - 36);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block" role="img" aria-label="Cumulative result in R">${[lo, 0, hi].filter((z, i, a) => a.indexOf(z) === i).map((z) => `<line x1="46" x2="${w - 14}" y1="${Y(z)}" y2="${Y(z)}" stroke="var(--line2)" stroke-dasharray="${z ? "" : "4 4"}"/><text x="40" y="${Y(z) + 4}" text-anchor="end" font-size="11">${z.toFixed(1)}R</text>`).join("")}<path d="${cv.map((z, i) => (i ? "L" : "M") + X(i).toFixed(1) + "," + Y(z.v).toFixed(1)).join("")}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>${cv.map((z, i) => `<circle cx="${X(i)}" cy="${Y(z.v)}" r="7" fill="transparent" data-tip="<b>${esc(fmtDate(z.d))}</b><br>${r1(z.r)} · total ${r1(z.v)}"/>`).join("")}</svg>`;
  }
  V.performance = () => {
    const F = (UI.f ||= A.store.get("fwf", {})), all = results(), base = all.filter((t) => FILT.every(([k]) => !F[k] || matchF(t, k, F[k]))), s = stat(base);
    const tile = (l, v, u, c = "") => `<div class="card stat"><div class="l">${l}</div><div class="v ${c}">${v}</div><div class="s">${u}</div></div>`, sg = (v) => (v > 0 ? "win" : v < 0 ? "loss" : "");
    const line = (l, t) => { const z = stat(t); return `<tr><td><b>${l}</b></td><td class="r num">${z.n}</td><td class="r num">${z.wr == null ? "—" : pct(z.wr)}</td><td class="r num ${sg(z.exp)}">${r1(z.exp)}</td><td class="r num">${r1(z.aw)}</td><td class="r num">${r1(z.al)}</td><td class="r num ${sg(z.tot)}">${z.n ? r1(z.tot, 1) : "—"}</td><td class="r num">${z.n ? r1(z.dd, 1) : "—"}</td></tr>`; };
    const th = `<thead><tr><th></th><th class="r">Trades</th><th class="r">Win rate</th><th class="r">Expectancy</th><th class="r">Avg win</th><th class="r">Avg loss</th><th class="r">Total</th><th class="r">Max DD</th></tr></thead>`;
    const pass = DB.log.filter((t) => !t.del && ["skipped", "missed", "cancelled"].includes(t.status)).length;
    return `<div class="tr-filters" style="margin-bottom:16px">${FILT.map(([k, l, o]) => `<select data-act-change="filter" data-arg="${k}" aria-label="${l}"><option value="">${l}: all</option>${o.map(([v, t]) => `<option value="${v}" ${F[k] === v ? "selected" : ""}>${l}: ${t}</option>`).join("")}</select>`).join("")}${Object.values(F).some(Boolean) ? act("clearF", "Clear") : ""}</div>
      ${!all.length ? card("", `<div class="empty"><b>No closed setups yet.</b><p>Results come from setups you close here and from Notion journal pages where Execution Model is filled in. Nothing is estimated.</p>${act("newSetup", "Record a setup", "", "primary")}</div>`) : `
      ${s.n < 30 ? `<div class="banner"><b>${s.n} result${s.n === 1 ? "" : "s"} in this view.</b> Small samples swing widely. Treat these numbers as a record, not as proof of an edge.</div>` : ""}
      <div class="grid g6">${tile("Average R", r1(s.exp), "expectancy per trade", sg(s.exp))}${tile("Win rate", s.wr == null ? "—" : pct(s.wr), `${s.w}W · ${s.l}L`)}${tile("Total", s.n ? r1(s.tot, 1) : "—", `${s.n} closed`, sg(s.tot))}${tile("Max drawdown", s.n ? r1(s.dd, 1) : "—", "peak to trough in R")}${tile("Profit factor", s.pf == null ? "—" : s.pf.toFixed(2), "R won ÷ R lost")}${tile("Not taken", pass, "passed, missed, cancelled")}</div>
      ${s.noR ? `<p class="mut">${s.noR} closed setup${s.noR > 1 ? "s have" : " has"} no R result and ${s.noR > 1 ? "are" : "is"} left out. Add an entry, stop and exit.</p>` : ""}
      ${card("Result in R", rCurve(s.cv), "mt")}
      ${card("Limit against market", `<div style="overflow-x:auto"><table class="tbl">${th}<tbody>${line("Limit (Model A)", base.filter((t) => t.model === "A"))}${line("Market (Model B)", base.filter((t) => t.model === "B"))}</tbody></table></div><p class="mut" style="margin-bottom:0">Judged separately on purpose. One can be working while the other isn't.</p>`, "mt")}
      ${card("What each condition adds", `<div style="overflow-x:auto"><table class="tbl">${th}<tbody>${FILT.filter(([k]) => !["model", "acct"].includes(k)).map(([k, l, o]) => o.map(([v, t]) => [l + ": " + t, base.filter((z) => matchF(z, k, v))]).filter((z) => z[1].some(isR)).map((z) => line(z[0], z[1])).join("")).join("")}</tbody></table></div>`, "mt")}`}`;
  };

  // ------------------------------------------------------------------ risk
  V.risk = () => `<div class="banner"><b>These are blank until you decide them.</b> The page doesn't suggest a number. It warns you when a setup or a day breaks one.</div>
    <div class="grid g2">${card("My risk rules", `<div class="grid g2" style="gap:0 14px">${num("risk.account", "Account size $")}${num("risk.perTrade", "Risk per trade $")}${num("risk.maxDay", "Maximum daily loss $")}${num("risk.maxTrades", "Maximum trades per day")}${num("risk.maxStreak", "Maximum losses in a row")}${num("risk.maxExp", "Maximum contracts open at once")}${lab("Daily cut-off, ET", `<input type="time" data-b="risk.cutoff" value="${esc(DB.risk.cutoff || "")}">`)}${sel("risk.inst", "Default contract", Object.keys(PV))}</div>${area("risk.stopRule", "Stop placement", "Where does the stop go, relative to the order block and the protected structure?")}${area("risk.invRule", "Structural invalidation", "What ends the idea even if the stop isn't hit?")}${area("risk.sizeRule", "Position sizing", "How do I choose the size? When do I cut it?")}<p class="mut" data-live="rpct">${LIVE.rpct()}</p>`)}
    <div class="grid">${card("Position size", `${lab("Stop distance in points", `<input type="number" step="any" data-ui="szPts" value="${esc(UI.szPts ?? "")}" placeholder="From entry to structural invalidation">`)}${live("size")}<p class="mut" style="margin-bottom:0">The stop goes where the structure is wrong. Then the size follows. Never the other way round. Slippage and fees come on top.</p>`)}
      ${card("High R:R is not high probability", `${lab("Planned R:R", `<input type="number" step="any" data-ui="beR" value="${esc(UI.beR ?? "")}" placeholder="Example: 5">`)}<p data-live="be">${LIVE.be()}</p><p class="mut" style="margin-bottom:0">A distant target lowers the win rate you need. It also makes that win less likely. Tight stops away from protected structure give the ratio, and only your own record can say whether the hit rate is there.</p>`)}
      ${card("Today against my limits", live("limits"))}</div></div>
    ${card("Capital first", `<p>The live account is planned at around $10,000 of family money, and only if the forward tests support it. The job of that account is to survive while the process repeats. Before live, the evidence has to pass the gates you set on the 2027 page.</p><a class="btn sm" href="#framework/year">Open the 2027 gates</a> <a class="btn sm ghost" href="#sim">Open the Risk Simulator</a>`, "mt")}`;

  // ------------------------------------------------------------------ review
  V.review = () => {
    const d = D(), t = logOf(UI.date), tk = t.filter((z) => TAKEN.includes(z.status)), hist = Object.entries(DB.days).filter(([, v]) => adherence(v) != null).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 20);
    return `<div class="fw-2"><div class="grid">${card("Session review", `${sel("day.rm", "What did I do today?", [["A", "Limit trades"], ["B", "Market trades"], ["AB", "Both models"], ["0", "No trade"]])}${C.REVIEW.map(([k, q, w]) => `<div class="fw-q"><span>${q}${w ? ` ${tag("Process", "acc")}` : ""}</span>${tri(`day.rv.${k}`, YNA, q)}</div>`).join("")}${area("day.good", "What did I execute well?", "", 3)}${area("day.imp", "What should I improve?", "", 3)}`)}</div>
      <div class="grid fw-side">${card("Process score", live("adh"), "glow")}${card("Setups that day", t.length ? `<table class="tbl"><tbody>${t.map(setupRow).join("")}</tbody></table>` : `<p class="mut" style="margin:0">None recorded. A session without a trade is a valid result.</p>`)}
      ${card("Notion", `<p class="mut" style="margin-top:0">${tk.length ? "Open each setup to send it. This button sends the session review as its own page." : "Sends today's plan and review to your Trading Journal as a no-trade session."}</p>${act("notionDay", d.nid ? "Update session in Notion" : "Send session to Notion")}${d.nurl ? ` <a class="btn sm ghost" href="${esc(d.nurl)}" target="_blank" rel="noopener">Open</a>` : ""}`)}</div></div>
      ${card("Past reviews", hist.length ? `<table class="tbl"><thead><tr><th>Day</th><th>Process</th><th>Did well</th><th>Improve</th></tr></thead><tbody>${hist.map(([k, v]) => `<tr class="row" data-act="goDay" data-arg="${k}"><td>${esc(fmtDate(k))}</td><td class="num">${pct(adherence(v))}</td><td>${esc((v.good || "—").slice(0, 120))}</td><td>${esc((v.imp || "—").slice(0, 120))}</td></tr>`).join("")}</tbody></table>` : `<p class="mut">Reviews appear here once you answer the process questions.</p>`, "mt")}`;
  };

  // ------------------------------------------------------------------ 2027: stay with one framework, change it only on evidence
  const isoWeek = (s) => { const d = parseISO(s), x1 = new Date(d); x1.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const y = x1.getFullYear(), f = new Date(y, 0, 4); return `${y}-W${A.pad(1 + Math.round(((x1 - f) / 864e5 - 3 + ((f.getDay() + 6) % 7)) / 7))}`; };
  const perKey = (kind) => (kind === "w" ? isoWeek(UI.date) : kind === "m" ? UI.date.slice(0, 7) : `${UI.date.slice(0, 4)}-Q${Math.ceil(+UI.date.slice(5, 7) / 3)}`), inPer = (d, k) => (k.includes("W") ? isoWeek(d) === k : k.includes("Q") ? `${d.slice(0, 4)}-Q${Math.ceil(+d.slice(5, 7) / 3)}` === k : d.startsWith(k));
  function gateRows() {
    const g = DB.year.gates || {}, from = g.from || "0000", rs = results().filter((t) => t.acct === "Paper" && t.date >= from), s = stat(rs), ds = Object.entries(DB.days).filter(([k, v]) => k >= from && adherence(v) != null).map(([, v]) => adherence(v)), ad = ds.length ? ds.reduce((a, b) => a + b, 0) / ds.length : null, wk = new Set(rs.map((t) => isoWeek(t.date))).size;
    return [["n", "Closed paper setups, at least", s.n, (v, q) => v >= q, (v) => v], ["wk", "Weeks with paper setups, at least", wk, (v, q) => v >= q, (v) => v], ["ad", "Average process score %, at least", ad == null ? null : ad * 100, (v, q) => v >= q, (v) => v.toFixed(0) + "%"], ["exp", "Expectancy in R, at least", s.exp, (v, q) => v >= q, (v) => r1(v)], ["dd", "Drawdown no deeper than (R)", s.n ? Math.abs(s.dd) : null, (v, q) => v <= Math.abs(q), (v) => v.toFixed(1) + "R"]].map(([k, t, v, f, fm]) => ({ k, t, v, show: v == null ? "no data" : fm(v), q: n(g[k]), ok: v != null && n(g[k]) != null && f(v, n(g[k])) }));
  }
  V.year = () => {
    const y = DB.year, G = gateRows(), setN = G.filter((g) => g.q != null).length, kind = UI.per || "w", key = perKey(kind), pp = `per.${key}.`, P = stat(results().filter((t) => inPer(t.date, key))), ad = Object.entries(DB.days).filter(([k, v]) => inPer(k, key) && adherence(v) != null).map((z) => adherence(z[1]));
    const months = A.MONTHS.map((m, i) => { const last = new Date(2027, i + 1, 0).getDate(); let c = ""; for (let q = 1; q <= last; q++) { const d = new Date(2027, i, q), k = iso(d); if (d.getDay() % 6 === 0) continue; const v = DB.days[k], a = adherence(v), tk = logOf(k).some((t) => TAKEN.includes(t.status)); c += `<button type="button" data-act="goDay" data-arg="${k}" class="${a == null ? (v ? "p" : "") : a === 1 ? "g" : a >= 0.7 ? "a" : "r"}" data-tip="${esc(fmtDate(k))}<br>${a == null ? (v ? "Plan started, not reviewed" : "Nothing recorded") : "Process " + pct(a) + (tk ? "" : " · no trade")}" aria-label="${esc(fmtDate(k))}"></button>`; } return `<div><span>${m.slice(0, 3)}</span><div>${c}</div></div>`; }).join("");
    return `<section class="card glow"><div class="between" style="flex-wrap:wrap"><div><div class="kicker">2027</div><h2 style="margin:6px 0 10px;font-size:28px">One framework, all year</h2></div>${y.signed ? tag("Signed by " + esc(y.signed) + " on " + esc(fmtDate(y.signedOn, { month: "short", day: "numeric", year: "numeric" })), "win") : ""}</div>
      <p>I trade this framework for all of 2027. I judge a day by the process and the framework by the sample. I don't add a new indicator, model or educator because of a losing week. When something should change, it goes through the change log with evidence, one change at a time.</p>${y.signed ? act("unsign", "Withdraw signature", "", "sm ghost") : `<div class="row"><input type="text" id="fwSign" placeholder="Type your name to commit" style="max-width:260px" aria-label="Your name">${act("sign", "Commit to 2027", "", "primary")}</div>`}</section>
      ${card("Every trading day of 2027", `<div class="fw-year">${months}</div><div class="chips" style="margin-top:14px"><span class="fw-k g"></span>Process 100% <span class="fw-k a"></span>70% or more <span class="fw-k r"></span>Below 70% <span class="fw-k p"></span>Planned, not reviewed</div><p class="mut" style="margin-bottom:0">Colour shows process, never profit. A no-trade day can be green.</p>`, "mt")}
      <div class="grid g2 mt">${card("Gates before live money", `<p class="mut" style="margin-top:0">You choose each number before you collect the evidence. The right column is computed from your paper setups and reviews.</p>${lab("Count evidence from", `<input type="date" data-b="year.gates.from" data-re value="${esc(y.gates?.from || "")}">`)}${G.map((g) => `<div class="fw-gate ${g.ok ? "ok" : ""}"><span>${g.t}</span><input type="number" step="any" data-b="year.gates.${g.k}" data-n data-re value="${esc(y.gates?.[g.k] ?? "")}" placeholder="Set" aria-label="${g.t}"><b class="num">${g.show}</b></div>`).join("")}<div class="fw-v ${setN === G.length && G.every((g) => g.ok) ? "go" : "stop"}" style="margin-top:14px"><b>${setN < G.length ? "GATES NOT SET" : G.every((g) => g.ok) ? "EVIDENCE PASSES YOUR GATES" : "STAY ON PAPER"}</b><span>${setN < G.length ? `${G.length - setN} still blank` : G.every((g) => g.ok) ? "Past results don't guarantee future ones. Start at the smallest size." : `${G.filter((g) => !g.ok).length} not met`}</span></div>`)}
      ${card("Weekly, monthly and quarterly review", `<div class="between" style="flex-wrap:wrap;margin-bottom:12px"><span class="seg">${[["w", "Week"], ["m", "Month"], ["q", "Quarter"]].map(([k, t]) => `<button type="button" data-act="per" data-arg="${k}" class="${kind === k ? "on" : ""}">${t}</button>`).join("")}</span><b class="num">${key}</b></div><div class="fw-kv">${[["Closed", P.n], ["Expectancy", r1(P.exp)], ["Total", P.n ? r1(P.tot, 1) : "—"], ["Process", ad.length ? pct(ad.reduce((a, b) => a + b, 0) / ad.length) : "—"]].map(([a, b]) => `<div><span>${a}</span><b class="num">${b}</b></div>`).join("")}</div>${area(pp + "good", "What worked, with evidence")}${area(pp + "bad", "Which rule did I break most?")}${area(pp + "one", "The one thing I fix next")}${triRow(pp + "kept", "Did I stay with this framework?", [["y", "Yes"], ["n", "No"]])}`)}</div>
      ${card("Strategy change log", `<p class="mut" style="margin-top:0">Nothing changes in the middle of a session. Propose it, collect evidence, then accept or reject it at a review.</p>${(y.changes || []).slice().reverse().map((c) => { const p = `year.changes.#${c.id}.`; return `<div class="fw-item"><div class="fw-ih"><b>${esc(fmtDate(c.on, { month: "short", day: "numeric", year: "numeric" }))}</b>${tag(c.st || "Proposed", c.st === "Accepted" ? "win" : c.st === "Rejected" ? "loss" : "warn")}</div>${c.st ? `<p><b>${esc(c.what || "")}</b></p><p class="mut">${esc(c.why || "")}</p><p class="mut">Evidence: ${esc(c.ev || "none")} (${esc(c.n ?? 0)} examples)</p>` : `${txt(p + "what", "Change")}${txt(p + "why", "Reason")}<div class="grid g2" style="gap:0 14px">${txt(p + "ev", "Evidence")}${num(p + "n", "Examples counted")}</div><div class="row">${act("chg", "Accept", c.id + "|Accepted")}${act("chg", "Reject", c.id + "|Rejected", "sm ghost")}</div>`}</div>`; }).join("")}${act("addChg", "Propose a change")}`, "mt")}`;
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
    jump: (a) => { const e = document.getElementById(a); if (e) e.closest(".card").scrollIntoView({ behavior: A.S.motion ? "smooth" : "auto", block: "start" }); },
    add: (k) => { editDay((d) => (d[k] ||= []).push({ id: uid() })); redraw(); }, addStr: (k) => { editDay((d) => (d.str ||= []).push({ id: uid(), kind: k, st: "Intact" })); redraw(); },
    del: (a) => { const [k, id] = a.split(":"); const it = (D()[k] || []).find((z) => z.id === id) || {}; if (Object.keys(it).length > 3 && !ask("Remove this entry?")) return; editDay((d) => (d[k] = d[k].filter((z) => z.id !== id))); redraw(); },
    star: (id) => { editDay((d) => d.obs.forEach((o) => (o.star = o.id === id ? !o.star : false))); redraw(); },
    carry: () => {
      const last = Object.keys(DB.days).filter((k) => k < UI.date).sort().reverse().find((k) => { const d = DB.days[k]; return d.str?.length || d.obs?.length || d.mnsr?.length; });
      if (!last) return A.toast("No earlier plan to bring forward");
      const p = DB.days[last], cp = (a) => JSON.parse(JSON.stringify(a)).map((z) => ({ ...z, id: uid(), from: z.from || z.id })); let c = 0;
      editDay((d) => [["str", (z) => z.st !== "Taken"], ["obs", (z) => !["Used", "Invalidated"].includes(z.st)], ["mnsr", (z) => z.st !== "Invalidated"]].forEach(([k, f]) => { const have = new Set((d[k] || []).map((z) => z.from)), nw = cp((p[k] || []).filter((z) => f(z) && !have.has(z.from || z.id))); nw.forEach((z) => { delete z.star; delete z.ob; }); c += nw.length; if (nw.length) d[k] = (d[k] || []).concat(nw); }));
      A.toast(c ? `${c} open item${c > 1 ? "s" : ""} from ${fmtDate(last)}. Check that each still holds.` : "Nothing new to bring forward"); redraw();
    },
    sch: (a) => { UI.sch = a; redraw(); }, mode: (a) => { set("day.mode", a); redraw(); }, newSetup: () => newSetup(), fromOb: (id) => newSetup((D().obs || []).find((o) => o.id === id)), open: (id) => openSetup(id), allLog: () => { UI.allLog = 1; redraw(); },
    pick: (a, el) => { const [id, k, v] = a.split("|"), t = DB.log.find((z) => z.id === id), s = new Set(t[k] || []); s.has(v) ? s.delete(v) : s.add(v); t[k] = [...s]; t.u = Date.now(); persist(); el.classList.toggle("acc", s.has(v)); el.setAttribute("aria-pressed", s.has(v)); },
    rmShot: (a) => { const [id, s] = a.split("|"), t = DB.log.find((z) => z.id === id); t.shots = t.shots.filter((z) => z !== s); t.u = Date.now(); persist(); openSetup(id); },
    rmSetup: (id) => { if (!ask("Delete this setup from the terminal? A page already sent to Notion stays there.")) return; const i = DB.log.findIndex((z) => z.id === id); DB.log[i] = { id, del: 1, u: Date.now(), date: DB.log[i].date }; persist(); A.closeDrawer(); redraw(); },
    notion: (id, el) => pushNotion(DB.log.find((z) => z.id === id), setupValues, el, () => openSetup(id)), notionDay: (a, el) => { editDay(() => {}); pushNotion(D(), dayValues, el, redraw); },
    clearF: () => { UI.f = {}; A.store.set("fwf", {}); redraw(); }, per: (a) => { UI.per = a; redraw(); },
    sign: () => { const v = $("#fwSign").value.trim(); if (!v) return A.toast("Type your name first"); set("year.signed", v); set("year.signedOn", iso(new Date())); redraw(); }, unsign: () => { if (!ask("Withdraw your 2027 commitment?")) return; set("year.signed", ""); set("year.signedOn", ""); redraw(); },
    addChg: () => { (DB.year.changes ||= []).push({ id: uid(), on: iso(new Date()) }); DB.year.u = Date.now(); persist(); redraw(); },
    chg: (a) => { const [id, st] = a.split("|"), c = DB.year.changes.find((z) => z.id === id); if (!has(c.what)) return A.toast("Write the change first"); if (st === "Accepted" && (!has(c.ev) || !(n(c.n) > 0))) return A.toast("Accepting needs evidence and a number of examples"); c.st = st; c.dec = iso(new Date()); DB.year.u = Date.now(); persist(); redraw(); },
    choice: (a) => { const [k, v] = a.split("|"); set(`defs.${k}.choice`, v); redraw(); }, sug: (k) => { set(`defs.${k}.txt`, C.DEFS.find((d) => d.k === k).sug); redraw(); },
    defOk: (k) => { const d = C.DEFS.find((z) => z.k === k), v = DB.defs[k] || {}; if (!v.ok && d.choice && !v.choice) return A.toast("Choose one of the two first"); if (!v.ok && !d.choice && !has(v.txt)) return A.toast("Write your rule first"); set(`defs.${k}.ok`, v.ok ? "" : true); redraw(); },
    term: (t) => { UI.term = UI.term === t ? "" : t; redraw(); }, toDef: (i) => { const h = findIn()[+i], k = TDEF[UI.term]; set(`defs.${k}.ex`, ((DB.defs[k]?.ex || "") + `\n${h.l.who}, ${h.l.t}${h.t ? " at " + h.t : ""}: “${h.x}”`).trim()); A.toast("Added to the definition"); },
    export: () => { const b = new Blob([JSON.stringify({ about: "ar15.nq trading framework export", at: new Date().toISOString(), hierarchy: C.STACK, criteria: C.CRITERIA, models: { A: C.MODEL_A, B: C.MODEL_B }, automation: C.AUTO, db: DB }, null, 2)], { type: "application/json" }), a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `ar15-framework-${iso(new Date())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); },
  };
  const CHG = {
    pickDay: (v) => { if (!v) return; const w = parseISO(v).getDay(); UI.date = w === 6 ? iso(addDays(parseISO(v), 2)) : w === 0 ? iso(addDays(parseISO(v), 1)) : v; redraw(); },
    filter: (v, a) => { UI.f[a] = v; A.store.set("fwf", UI.f); redraw(); },
    imp: (v, id) => { const z = A.TRADES.db.trades.find((q) => q.id === v), t = DB.log.find((q) => q.id === id); if (!z) return; const e = A.tzParts(new Date(z.tIn), "America/New_York"); Object.assign(t, { entry: +z.entry, exit: +z.exit, qty: z.qty, dir: z.dir > 0 ? "long" : "short", net: Math.round(z.net * 100) / 100, time: `${A.pad(e.h)}:${A.pad(e.mi)}`, status: "closed", imp: v, u: Date.now() }); if (PV[z.root]) t.inst = z.root; persist(); openSetup(id); },
    shot: async (v, id, el) => { if (!A.SERVER) return A.toast("Open the dashboard from its server to add screenshots"); const t = DB.log.find((q) => q.id === id); for (const f of el.files) { try { const r = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": f.type }, body: f }), j = await r.json(); if (!r.ok) throw new Error(j.error); (t.shots ||= []).push(j.url); } catch (e) { A.toast("Upload failed: " + e.message); } } t.u = Date.now(); persist(); openSetup(id); },
    restore: async (v, a, el) => { try { const j = JSON.parse(await el.files[0].text()); if (!j.db || !Array.isArray(j.db.log)) throw 0; DB = merge(DB, j.db); persist(); A.toast("Restored. The newest version of each record was kept."); redraw(); } catch { A.toast("That isn't a framework export"); } },
  };

  // ------------------------------------------------------------------ Notion: sent only when you press the button
  const lvTxt = (ks, d) => KEYLV().concat(OPENS).filter(([k]) => ks.includes(k) && n(d.lv?.[k]?.p) != null).map(([k, t]) => `${t} ${px(d.lv[k].p)}${n(d.lv[k].p2) != null ? "–" + px(d.lv[k].p2) : ""} (${d.lv[k].st || "Untouched"})${has(d.lv[k].n) ? ": " + d.lv[k].n : ""}`).join("; ");
  function planValues(d) {
    const vp = (k) => { const v = d.vp?.[k] || {}; return [["VAH", "vah"], ["POC", "poc"], ["VAL", "val"], ["HVN", "hvn"], ["LVN", "lvn"]].filter((z) => n(v[z[1]]) != null).map((z) => `${z[0]} ${px(v[z[1]])}`).concat([v.st, v.bal, v.n].filter(has)).join(" · "); }, st = (k) => (d.str || []).filter((r) => r.kind === k).map((r) => `${r.tf || ""} ${r.side || ""} ${px(r.p)}: ${r.why || "no reason written"}${has(r.exc) ? ` (exception: ${r.exc})` : ""}`.trim()).join("; "), N = d.nar || {};
    return { "QT Timing": [d.win, d.qt].filter(has).join(" · "), "AMT Context": d.amt, "Prev Week Profile": vp("pw"), "Overnight Profile": vp("on"), "Prev RTH Profile": vp("rth"), "MNSR Levels": (d.mnsr || []).map((m) => `${px(m.p)}${n(m.p2) != null ? "–" + px(m.p2) : ""} ${m.tf || ""} ${m.st || ""} ${m.rel || ""}`.trim()).join("; "), "3:55 High / Low": lvTxt(["h355", "l355"], d), "9:30 FP": lvTxt(["g930", "w930"], d), "10:00 FP": lvTxt(["g10", "w10"], d), "LITxAMD Narrative": [N.sum, has(N.acc) && "Accumulation: " + N.acc, has(N.ind) && "Inducement: " + N.ind, has(N.man) && "Manipulation: " + N.man, has(N.dis) && "Distribution: " + N.dis].filter(Boolean).join("\n"), "Protected Structure": st("p"), "Unprotected Structure": st("u"), "Liquidity Objective": d.st?.obj, Bias: { long: "Bullish", short: "Bearish", none: "Neutral" }[d.st?.dir] };
  }
  function setupValues(t) {
    const d = DB.days[t.date] || {}, c = calc(t), g = grade(t).k, cl = t.status === "closed", taken = TAKEN.includes(t.status), a = adherence(d);
    return { ...planValues(d), Name: `Framework · ${t.inst || ""} ${dirName(t.dir).toLowerCase()} · ${t.model === "A" ? "Limit" : t.model === "B" ? "Market" : "No model"} · ${cl && c.r != null ? r1(c.r) : stName(t.status)}`, Date: t.date, Session: t.sess ? [t.sess] : [], "Execution Model": taken ? { A: "Limit (Model A)", B: "Market (Model B)" }[t.model] : "No trade", Bias: { long: "Bullish", short: "Bearish" }[t.dir], Account: { Paper: "Paper (framework)", Eval: "Eval", Funded: "Funded" }[t.acct], "Order Block": t.ob, "Liquidity Objective": t.obj || d.st?.obj, "OTE Aligned": t.crit?.ote === "y", "Away From Protected": t.crit?.away === "y", "Towards Unprotected": t.crit?.toward === "y", "SMT / SSMT": t.smt?.length ? t.smt : ["None"], RBOS: t.rbos, "Entry Price": n(t.entry), "Stop Price": n(t.stop), "Target Price": n(t.target), "Risk $": c.risk ?? null, "Potential R:R": c.rr != null ? +c.rr.toFixed(2) : null, "R Multiple": cl && c.r != null ? +c.r.toFixed(2) : null, Result: !taken ? "No Trade" : cl && c.r != null ? (c.r > 0 ? "Win" : c.r < 0 ? "Loss" : "Breakeven") : null, Grade: { "A+": "A+", Acceptable: "A", "Low quality": "C", Invalid: "F", "No trade": "F" }[g], "Execution Quality": t.q, Mistakes: t.mis || [], Lesson: [t.les, t.note].filter(has).join("\n"), "Rules Followed": a == null ? null : a === 1 };
  }
  function dayValues(d) { const tk = logOf(UI.date).filter((z) => TAKEN.includes(z.status)).length, a = adherence(d); return { ...planValues(d), Name: `Framework · session review${a != null ? ` · process ${pct(a)}` : ""}`, Date: UI.date, ...(tk ? { "Trades Taken": tk } : { "Execution Model": "No trade", Result: "No Trade" }), "Order Block": (d.obs || []).map((o) => `${obName(o)} (${obClass(o, d).k})`).join("; "), Lesson: [has(d.good) && "Executed well: " + d.good, has(d.imp) && "Improve: " + d.imp].filter(Boolean).join("\n"), "Rules Followed": a == null ? null : a === 1 }; }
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
  const TABS = [["Trade the day", [["command", "Command"], ["plan", "Plan"], ["blocks", "Order blocks"], ["checklist", "Checklist"], ["setups", "Setups"], ["review", "Review"]]], ["Prove it", [["performance", "Performance"], ["risk", "Risk"], ["year", "2027"]]], ["Know it", [["playbook", "Playbook"], ["definitions", "Definitions"], ["lectures", "Lectures"], ["automation", "Automation"]]]];
  const DAYTABS = ["command", "plan", "blocks", "checklist", "review", "year"];
  A.VIEWS.framework = (main, rest) => {
    const tab = V[rest[0]] ? rest[0] : "command"; UI.tab = tab;
    main.innerHTML = A.topbar("My Trading Framework", "Time, context, price, structure, narrative, execution. One job each.") + `<div class="fw"><nav class="fw-tabs" aria-label="Framework pages">${TABS.map(([g, t]) => `<div><span>${g}</span><div>${t.map(([k, l]) => `<a href="#framework/${k}" class="${k === tab ? "on" : ""}" ${k === tab ? 'aria-current="page"' : ""}>${l}</a>`).join("")}</div></div>`).join("")}</nav>${DAYTABS.includes(tab) ? dayBar() : ""}${V[tab]()}</div>`;
    A.wireTopbar(main); wire($(".fw", main)); const on = $(".fw-tabs a.on", main), bar = $(".fw-tabs", main); if (on && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2;
  };
  // closing a setup refreshes the page behind it
  new MutationObserver(() => { if (UI.drawer && !$("#drawer").classList.contains("on")) { UI.drawer = 0; if ((location.hash || "").startsWith("#framework")) redraw(); } }).observe($("#drawer"), { attributes: true, attributeFilter: ["class"] });
  setInterval(() => { if ((location.hash || "").startsWith("#framework")) $$('[data-live^="clock"],[data-live^="limits"]').forEach((e) => (e.innerHTML = LIVE[e.dataset.live.split(":")[0]]())); }, 15000);

  A.ICONS.framework = A.ICONS.home.replace(/>.*<\/svg>$/, '><path d="M12 3 21 8l-9 5-9-5z"/><path d="m3 12.5 9 5 9-5"/><path d="m3 17 9 5 9-5"/></svg>');
  if (!A.NAV.some((z) => z && z[0] === "framework")) A.NAV.splice(1, 0, ["framework", "My Trading Framework"]);
  A.FRAMEWORK = { get db() { return DB; }, merge, structure, obClass, conf, smtOf, rbosOf, grade, calc, stat, results, limits, segs, setupValues, dayValues, oteOf };
})();
