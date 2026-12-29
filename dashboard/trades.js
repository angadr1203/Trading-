/* ar15.nq — trade journal: CSV import (NinjaTrader, Tradovate, TopstepX, Rithmic and other fill or trade exports),
   a trades table with tags, setups, mistakes, notes and screenshots, and the analytics built on them.
   Imported trades are stored in data/trades.js through the local server (and in this browser as a fallback),
   and their daily totals feed the Calendar, Today, Daily Review and P&L card. */
(function () {
  "use strict";
  const A = window.App;
  const { $, $$, esc, money, moneyTxt, cls, pct, fmtDate, iso, parseISO, addDays, DOW, MONTHS, ICONS } = A;
  const S = () => A.S;

  // ------------------------------------------------------------------ store
  const BLANK = () => ({ v: 1, updated: 0, trades: [], meta: {}, imports: [], cfg: { commission: 0, beTrade: 10, useForDays: true, pv: {} } });
  function load() {
    const srv = window.TJ_TRADES && Array.isArray(window.TJ_TRADES.trades) ? window.TJ_TRADES : null;
    const loc = A.store.get("trades", null);
    const pick = [srv, loc].filter(Boolean).sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
    const d = Object.assign(BLANK(), pick || {});
    d.cfg = Object.assign(BLANK().cfg, d.cfg || {});
    return d;
  }
  let DB = load();
  let saveT = 0;
  function persist(now) {
    DB.updated = Date.now();
    try { A.store.set("trades", DB); } catch { /* browser storage full: the server copy still saves */ }
    clearTimeout(saveT);
    const send = async () => {
      if (!A.SERVER) return;
      try { const r = await fetch("/api/trades", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(DB) }); if (!r.ok) throw 0; }
      catch { A.toast("Couldn't save to the dashboard server — saved in this browser only"); }
    };
    if (now) return send();
    saveT = setTimeout(send, 600);
  }
  const meta = (id) => (DB.meta[id] ||= { tags: [], setup: "", mistakes: [], notes: "", rating: 0, risk: null, shots: [] });

  // ------------------------------------------------------------------ contracts
  const PV = { NQ: 20, MNQ: 2, ES: 50, MES: 5, YM: 5, MYM: 0.5, RTY: 50, M2K: 5, CL: 1000, MCL: 100, QM: 500, NG: 10000, GC: 100, MGC: 10, SI: 5000, SIL: 1000, HG: 25000, ZB: 1000, ZN: 1000, ZF: 1000, ZT: 2000, "6E": 125000, M6E: 12500, "6B": 62500, "6J": 12500000, "6A": 100000, "6C": 100000, BTC: 5, MBT: 0.1, ETH: 50, MET: 0.1 };
  const ALIAS = { ENQ: "NQ", EP: "ES", MNQ: "MNQ", RTY: "RTY", NQM: "NQ" };
  function rootOf(sym) {
    let s = String(sym || "").toUpperCase().trim().replace(/^\//, "").replace(/^F\.US\./, "").replace(/^CON\.F\.US\./, "");
    s = s.split(/[\s:]/)[0].split(".")[0];
    const m = s.match(/^([A-Z0-9]{1,4}?)[FGHJKMNQUVXZ]\d{1,2}$/);
    const r = m ? m[1] : s;
    return ALIAS[r] || r;
  }
  const pvOf = (root) => DB.cfg.pv[root] || PV[root] || null;

  // ------------------------------------------------------------------ parsing helpers
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, "");
    const first = text.slice(0, text.indexOf("\n") > 0 ? text.indexOf("\n") : text.length);
    const cnt = (c) => first.split(c).length - 1;
    const delim = cnt("\t") > cnt(",") && cnt("\t") > cnt(";") ? "\t" : cnt(";") > cnt(",") ? ";" : ",";
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === delim) { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += c;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ""));
  }
  const norm = (h) => String(h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  function num(v) {
    let s = String(v ?? "").trim();
    if (!s || s === "-" || /^n\/?a$/i.test(s)) return null;
    const neg = /\(.*\)/.test(s) || /^-|^\$-|-\$|^−/.test(s);
    s = s.replace(/[^0-9.,eE]/g, "");
    if (/,\d{1,2}$/.test(s) && !/\./.test(s)) s = s.replace(/\./g, "").replace(",", "."); // 1.234,50
    s = s.replace(/,/g, "");
    const n = parseFloat(s);
    return isNaN(n) ? null : neg ? -Math.abs(n) : n;
  }
  function parseTime(v, dateHint) {
    let s = String(v ?? "").trim();
    if (!s) return null;
    if (/^\d{1,2}:\d{2}/.test(s) && dateHint) s = dateHint + " " + s;
    if (/^\d{10,13}$/.test(s)) { const n = +s; return n < 1e12 ? n * 1000 : n; }
    let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})[ T,]+(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(AM|PM)?/i);
    if (m) {
      let [, mo, d, y, h, mi, se, ap] = m; y = +y < 100 ? 2000 + +y : +y; h = +h; if (ap) { if (/pm/i.test(ap) && h < 12) h += 12; if (/am/i.test(ap) && h === 12) h = 0; }
      const z = s.slice(m[0].length).trim().match(/^(?:UTC|GMT)?\s*(Z|[+-]\d{2}:?\d{2})$/i);
      if (z) { const off = z[1].toUpperCase() === "Z" ? 0 : (z[1][0] === "-" ? -1 : 1) * (+z[1].slice(1, 3) * 60 + +z[1].slice(-2)); return Date.UTC(y, mo - 1, +d, h, +mi, +(se || 0)) - off * 60000; }
      return new Date(y, mo - 1, +d, h, +mi, +(se || 0)).getTime();
    }
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return new Date(+m[3], m[1] - 1, +m[2]).getTime();
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?(\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/);
    if (m) {
      if (m[8]) { const z = m[8] === "Z" ? "Z" : m[8].length === 5 ? m[8].slice(0, 3) + ":" + m[8].slice(3) : m[8]; return Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4] || "00"}:${m[5] || "00"}:${m[6] || "00"}${(m[7] || "").slice(0, 4)}${z}`); }
      return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)).getTime();
    }
    const t = Date.parse(s);
    return isNaN(t) ? null : t;
  }
  const sideOf = (v) => { const s = String(v || "").trim().toLowerCase(); if (/^(b|buy|bot|bought|long|buy to (cover|open)|buytocover|cover)/.test(s)) return 1; if (/^(s|sell|sld|sold|short|sell ?short|sell to (open|close))/.test(s)) return -1; return 0; };
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  // ------------------------------------------------------------------ formats
  // column names are compared after lowercasing and removing spaces and punctuation; first match in each list wins
  const COLS = {
    sym: ["instrument", "contractname", "contract", "symbol", "ticker", "product", "market", "securityname", "description"],
    acct: ["account", "accountname", "accountid", "acct"],
    side: ["bs", "buysell", "side", "action", "direction", "marketpos", "type", "position", "longshort", "tradetype"],
    qty: ["filledqty", "qtyfilled", "fillqty", "filled", "quantity", "qty", "size", "contracts", "lots", "shares", "volume"],
    price: ["avgfillprice", "fillprice", "avgprice", "averageprice", "executionprice", "filledprice", "avgpx", "price"],
    time: ["filltime", "executiontime", "executedat", "filledat", "transacttime", "updatetime", "timestamp", "datetime", "time", "date", "createdat"],
    date: ["date", "tradedate", "tradeday"],
    entry: ["entryprice", "openprice", "avgentryprice", "avgentry", "entry"],
    exit: ["exitprice", "closeprice", "avgexitprice", "avgexit", "exit"],
    tIn: ["entrytime", "enteredat", "opentime", "entrydatetime", "entrydate", "opened", "opendate"],
    tOut: ["exittime", "exitedat", "closetime", "exitdatetime", "exitdate", "closed", "closedate"],
    pnl: ["profit", "pnl", "netpnl", "netprofit", "realizedpnl", "profitloss", "pl", "grosspnl", "realized"],
    fees: ["commission", "commissions", "fees", "fee", "totalfees", "comm", "clearingfee", "exchangefee", "ipfee", "nfafee"],
    status: ["status", "orderstatus"],
    mae: ["mae"], mfe: ["mfe"], cum: ["cumnetprofit", "cumulativenetprofit"],
  };
  function findCols(H) {
    const n = H.map(norm), out = {};
    for (const [k, names] of Object.entries(COLS)) {
      if (k === "fees") { out.fees = names.map((x) => n.indexOf(x)).filter((i) => i >= 0); continue; }
      for (const x of names) { const i = n.indexOf(x); if (i >= 0) { out[k] = i; break; } }
    }
    return out;
  }
  function detect(H) {
    const n = H.map(norm), has = (...xs) => xs.every((x) => n.includes(x));
    if (has("marketpos", "entryprice", "exitprice")) return { id: "ninja", name: "NinjaTrader trades", kind: "trades" };
    if (has("contractname", "enteredat", "exitedat")) return { id: "topstepx", name: "TopstepX trades", kind: "trades" };
    if (has("buyprice", "sellprice", "boughttimestamp", "soldtimestamp")) return { id: "tdvperf", name: "Tradovate Performance", kind: "pairs" };
    const c = findCols(H);
    if (c.entry != null && c.exit != null && (c.tIn != null || c.tOut != null) && c.sym != null) return { id: "trades", name: "Trade list", kind: "trades" };
    if (c.side != null && c.qty != null && c.price != null && c.time != null && c.sym != null) return { id: "fills", name: n.includes("bs") && n.includes("filltime") ? "Tradovate orders" : "Order fills", kind: "fills" };
    return null;
  }
  // header row: the first row that has at least 60% as many filled cells as the widest row
  function splitHeader(rows) {
    const w = Math.max(...rows.slice(0, 40).map((r) => r.filter(Boolean).length));
    const hi = rows.findIndex((r) => r.filter(Boolean).length >= Math.max(3, w * 0.6));
    return { H: rows[hi] || [], body: rows.slice(hi + 1) };
  }

  // fills -> round trips: a trade opens when the position leaves flat and closes when it is flat again
  function pairFills(fills) {
    const out = [], groups = {};
    fills.sort((a, b) => a.t - b.t).forEach((f) => (groups[f.acct + "|" + f.root] ||= []).push(f));
    let open = 0;
    for (const list of Object.values(groups)) {
      let pos = 0, cur = null;
      const start = (f, q) => { cur = { acct: f.acct, sym: f.sym, root: f.root, dir: f.side, tIn: f.t, ins: [], outs: [], fees: 0 }; cur.ins.push([q, f.price, f.t]); };
      for (const f of list) {
        let q = f.qty; const feePer = f.fee ? f.fee / f.qty : 0;
        if (!pos) { start(f, q); cur.fees += feePer * q; pos = f.side * q; continue; }
        if (Math.sign(pos) === f.side) { cur.ins.push([q, f.price, f.t]); cur.fees += feePer * q; pos += f.side * q; continue; }
        const c = Math.min(q, Math.abs(pos));
        cur.outs.push([c, f.price, f.t]); cur.fees += feePer * c; pos += f.side * c; q -= c;
        if (!pos) { out.push(cur); cur = null; if (q > 0) { start(f, q); cur.fees += feePer * q; pos = f.side * q; } }
      }
      if (pos) open++;
    }
    return { trades: out.map((t) => {
      const qIn = t.ins.reduce((s, x) => s + x[0], 0), vIn = t.ins.reduce((s, x) => s + x[0] * x[1], 0), vOut = t.outs.reduce((s, x) => s + x[0] * x[1], 0);
      const pv = pvOf(t.root);
      return { acct: t.acct, sym: t.sym, root: t.root, dir: t.dir, qty: qIn, entry: vIn / qIn, exit: vOut / qIn, tIn: t.tIn, tOut: t.outs.at(-1)[2], fees: t.fees, pts: (t.dir * (vOut - vIn)) / qIn, pv };
    }), open };
  }

  // returns { format, trades, skipped, open, needPv: [roots] }
  function importRows(rows, opts = {}) {
    const { H, body } = splitHeader(rows);
    const fmt = opts.map ? { id: "mapped", name: "Your column mapping", kind: opts.map.kind } : detect(H);
    if (!fmt) return { format: null, H };
    const c = opts.map ? opts.map.cols : findCols(H);
    const get = (r, k) => (c[k] != null && c[k] >= 0 ? r[c[k]] : "");
    const fees = (r) => (c.fees || []).reduce((s, i) => s + Math.abs(num(r[i]) || 0), 0);
    const acctName = opts.account || "";
    let trades = [], skipped = 0, open = 0;
    if (fmt.kind === "trades") {
      // does the P&L column already include fees? NinjaTrader exports a cumulative net column to check against
      let pnlNet = opts.pnlNet;
      if (pnlNet == null) {
        pnlNet = fmt.id === "ninja" ? false : fmt.id === "topstepx" ? false : true;
        if (c.cum != null && c.pnl != null) {
          let a = 0, b = 0, ea = 0, eb = 0;
          body.slice(0, 60).forEach((r) => { const p = num(get(r, "pnl")) || 0, f = fees(r), cum = num(get(r, "cum")); a += p; b += p - f; if (cum != null) { ea += Math.abs(cum - a); eb += Math.abs(cum - b); } });
          pnlNet = ea <= eb;
        }
      }
      for (const r of body) {
        const sym = get(r, "sym"), root = rootOf(sym), entry = num(get(r, "entry")), exit = num(get(r, "exit"));
        let qty = Math.abs(num(get(r, "qty")) || 0);
        const dHint = c.date != null ? String(get(r, "date")).split(/[ T]/)[0] : null;
        const tIn = parseTime(get(r, "tIn"), dHint), tOut = parseTime(get(r, "tOut"), dHint) ?? tIn;
        let dir = sideOf(get(r, "side"));
        if (!dir && entry != null && exit != null && num(get(r, "pnl")) != null) dir = Math.sign((exit - entry) * (num(get(r, "pnl")) || 0)) || 1;
        if (!sym || !qty || entry == null || exit == null || !(tIn || tOut)) { skipped++; continue; }
        const f = fees(r), pv = pvOf(root), p = num(get(r, "pnl"));
        let gross, net;
        if (p != null) { gross = pnlNet ? p + f : p; net = pnlNet ? p : p - f; }
        else if (pv) { gross = dir * (exit - entry) * qty * pv; net = gross - f; }
        else { gross = null; net = null; }
        const mae = num(get(r, "mae")), mfe = num(get(r, "mfe"));
        trades.push({ acct: acctName || get(r, "acct") || "", sym, root, dir, qty, entry, exit, tIn: tIn || tOut, tOut, gross, fees: f, net, pts: dir * (exit - entry), pv,
          mae: mae == null ? null : -Math.abs(mae), mfe: mfe == null ? null : Math.abs(mfe), feesKnown: (c.fees || []).length > 0 });
      }
    } else {
      const fills = [];
      if (fmt.kind === "pairs") {
        const n = H.map(norm), ix = (k) => n.indexOf(k);
        const iS = ix("symbol"), iQ = ix("qty"), iB = ix("buyprice"), iSe = ix("sellprice"), iP = ix("pnl"), iBt = ix("boughttimestamp"), iSt = ix("soldtimestamp");
        for (const r of body) {
          const sym = r[iS], root = rootOf(sym), q = Math.abs(num(r[iQ]) || 0), b = num(r[iB]), se = num(r[iSe]), tb = parseTime(r[iBt]), ts = parseTime(r[iSt]);
          if (!sym || !q || b == null || se == null || !tb || !ts) { skipped++; continue; }
          const p = num(r[iP]);
          if (p != null && se !== b && !DB.cfg.pv[root] && !PV[root]) DB.cfg.pv[root] = Math.round(Math.abs(p / ((se - b) * q)) * 1e6) / 1e6; // learn the point value from the row's P&L
          const acct = acctName || "";
          fills.push({ acct, sym, root, side: 1, qty: q, price: b, t: tb, fee: 0 }, { acct, sym, root, side: -1, qty: q, price: se, t: ts + (ts === tb ? 1 : 0), fee: 0 });
        }
      } else {
        for (const r of body) {
          if (c.status != null && get(r, "status") && !/fill|complete|execut|done/i.test(get(r, "status"))) continue;
          const sym = get(r, "sym"), root = rootOf(sym), raw = num(get(r, "qty")), price = num(get(r, "price"));
          const dHint = c.date != null && c.date !== c.time ? String(get(r, "date")).split(/[ T]/)[0] : null;
          const t = parseTime(get(r, "time"), dHint);
          let side = sideOf(get(r, "side")); if (!side && raw) side = Math.sign(raw);
          const qty = Math.abs(raw || 0);
          if (!sym || !qty || price == null || !t || !side) { skipped++; continue; }
          fills.push({ acct: acctName || get(r, "acct") || "", sym, root, side, qty, price, t, fee: fees(r) });
        }
      }
      const pr = pairFills(fills); open = pr.open;
      trades = pr.trades.map((t) => ({ ...t, gross: t.pv ? t.pts * t.qty * t.pv : null, net: null, mae: null, mfe: null, feesKnown: fills.some((f) => f.fee) }));
      trades.forEach((t) => { if (t.gross != null) t.net = t.gross - t.fees; });
    }
    const needPv = [...new Set(trades.filter((t) => t.gross == null).map((t) => t.root))];
    return { format: fmt, trades, skipped, open, needPv, H, cols: c };
  }
  // fills in fees from the commission setting and gross from point values set in the preview
  function finish(trades, { commission = 0, pv = {} } = {}) {
    return trades.map((t) => {
      const x = { ...t };
      const v = pv[x.root] || x.pv || pvOf(x.root);
      if (x.gross == null && v) { x.pv = v; x.gross = x.pts * x.qty * v; }
      if (!x.feesKnown && commission) x.fees = commission * x.qty;
      x.net = x.gross == null ? null : x.gross - (x.fees || 0);
      x.id = hash([x.acct, x.root, x.dir, x.qty, x.tIn, x.tOut, (+x.entry).toFixed(4), (+x.exit).toFixed(4)].join("|"));
      delete x.feesKnown;
      return x;
    }).filter((x) => x.net != null);
  }

  // ------------------------------------------------------------------ derived data
  const ET = "America/New_York";
  // futures trading day: anything after 6pm ET belongs to the next session
  function tday(t) { const p = A.tzParts(new Date(t), ET); return p.h >= 18 ? iso(addDays(parseISO(p.date), 1)) : p.date; }
  const hold = (t) => Math.max(0, (t.tOut - t.tIn) / 1000);
  const fmtHold = (s) => (s < 60 ? Math.round(s) + "s" : s < 3600 ? Math.round(s / 60) + "m" : s < 86400 ? (s / 3600).toFixed(1) + "h" : (s / 86400).toFixed(1) + "d");
  const etTime = (t) => A.fmtTime(new Date(t), ET);
  const px = (v) => (v == null ? "—" : (+v).toLocaleString("en-US", { maximumFractionDigits: 4 }));
  function res(t) { const be = DB.cfg.beTrade ?? 10; return Math.abs(t.net) <= be ? "be" : t.net > 0 ? "win" : "loss"; }
  const rOf = (t) => { const r = DB.meta[t.id]?.risk; return r ? t.net / r : null; };
  const SESS = [["Asia", 18, 24], ["Asia", 0, 2], ["London", 2, 7], ["NY pre-open", 7, 9.5], ["NY AM", 9.5, 12], ["NY lunch", 12, 13.5], ["NY PM", 13.5, 16], ["After hours", 16, 18]];
  function sessOf(t) { const p = A.tzParts(new Date(t.tIn), ET), h = p.h + p.mi / 60; return (SESS.find((s) => h >= s[1] && h < s[2]) || ["Other"])[0]; }

  function dayMap(ts) {
    const m = {};
    for (const t of ts) { const d = tday(t.tIn); const x = (m[d] ||= { net: 0, gross: 0, fees: 0, n: 0, w: 0, l: 0 }); x.net += t.net; x.gross += t.gross; x.fees += t.fees; x.n++; const r = res(t); if (r === "win") x.w++; else if (r === "loss") x.l++; }
    return m;
  }
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0);
  const sd = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };

  function analyze(list) {
    const ts = list.slice().sort((a, b) => a.tOut - b.tOut);
    const n = ts.length, W = ts.filter((t) => res(t) === "win"), L = ts.filter((t) => res(t) === "loss"), B = ts.filter((t) => res(t) === "be");
    const sum = (a, k = "net") => a.reduce((s, t) => s + (t[k] || 0), 0);
    const gp = ts.filter((t) => t.net > 0).reduce((s, t) => s + t.net, 0), gl = Math.abs(ts.filter((t) => t.net < 0).reduce((s, t) => s + t.net, 0));
    const net = sum(ts), gross = sum(ts, "gross"), fees = sum(ts, "fees");
    const avgW = W.length ? sum(W) / W.length : 0, avgL = L.length ? sum(L) / L.length : 0;
    // equity, drawdown and streaks by trade
    let eq = 0, peak = 0, mdd = 0, under = 0, bw = 0, bl = 0, rw = 0, rl = 0, mddPeak = 0;
    const curve = [], ddc = [];
    for (const t of ts) {
      eq += t.net; if (eq > peak) peak = eq; const dd = eq - peak; if (dd < mdd) { mdd = dd; mddPeak = peak; } if (dd < 0) under++;
      curve.push({ date: tday(t.tIn), v: eq, p: t.net }); ddc.push({ date: tday(t.tIn), v: dd, p: t.net });
      const r = res(t); if (r === "win") { rw++; rl = 0; } else if (r === "loss") { rl++; rw = 0; } bw = Math.max(bw, rw); bl = Math.max(bl, rl);
    }
    // by day
    const dm = dayMap(ts), days = Object.keys(dm).sort(), dn = days.map((d) => dm[d].net);
    let dPeak = 0, dEq = 0, ddStart = null, longest = 0, gd = 0, rd = 0, bgd = 0, brd = 0;
    days.forEach((d) => { dEq += dm[d].net; if (dEq >= dPeak) { if (ddStart) longest = Math.max(longest, (parseISO(d) - parseISO(ddStart)) / 864e5); dPeak = dEq; ddStart = null; } else if (!ddStart) ddStart = d; if (dm[d].net > 0) { gd++; rd = 0; } else if (dm[d].net < 0) { rd++; gd = 0; } bgd = Math.max(bgd, gd); brd = Math.max(brd, rd); });
    if (ddStart && days.length) longest = Math.max(longest, (parseISO(days.at(-1)) - parseISO(ddStart)) / 864e5);
    const green = dn.filter((x) => x > 0).length, red = dn.filter((x) => x < 0).length;
    const dsd = sd(dn), down = Math.sqrt(mean(dn.map((x) => Math.min(0, x) ** 2)));
    const holds = ts.map(hold), rs = ts.map(rOf).filter((x) => x != null);
    const ex = ts.filter((t) => t.mae != null && t.mfe != null && t.mfe - t.mae > 0);
    const wr = W.length + L.length ? W.length / (W.length + L.length) : 0, payoff = avgL ? avgW / Math.abs(avgL) : 0;
    const base = (S().startBalance || 0) + mddPeak;
    const nets = ts.map((t) => t.net), clean = ts.filter((t) => !(DB.meta[t.id]?.mistakes || []).length), tagged = ts.some((t) => (DB.meta[t.id]?.mistakes || []).length);
    return {
      n, wins: W.length, losses: L.length, be: B.length, net, gross, fees, gp, gl, winRate: wr, pf: gl ? gp / gl : gp ? Infinity : 0, exp: n ? net / n : 0,
      avgW, avgL, payoff, bestT: n ? Math.max(...nets) : 0, worstT: n ? Math.min(...nets) : 0, curve, ddc, mdd, mddPct: base > 0 ? mdd / base : null, timeUnder: n ? under / n : 0, longestDD: Math.round(longest),
      recovery: mdd ? net / Math.abs(mdd) : null, bw, bl, days: days.length, green, red, dayWin: green + red ? green / (green + red) : 0, bestDay: dn.length ? Math.max(...dn) : 0, worstDay: dn.length ? Math.min(...dn) : 0,
      avgDay: mean(dn), sdDay: dsd, sharpe: dsd ? (mean(dn) / dsd) * Math.sqrt(252) : null, sortino: down ? (mean(dn) / down) * Math.sqrt(252) : null, bgd, brd,
      avgHold: mean(holds), holdW: mean(W.map(hold)), holdL: mean(L.map(hold)), tpd: days.length ? n / days.length : 0,
      kelly: payoff ? wr - (1 - wr) / payoff : null, sqn: n > 1 && sd(nets) ? (Math.sqrt(Math.min(n, 100)) * mean(nets)) / sd(nets) : null,
      rN: rs.length, rTotal: rs.reduce((s, x) => s + x, 0), rAvg: mean(rs),
      exN: ex.length, avgMAE: mean(ex.map((t) => t.mae)), avgMFE: mean(ex.map((t) => t.mfe)), capture: ex.length ? mean(ex.map((t) => (t.gross - t.mae) / (t.mfe - t.mae))) : null,
      cleanN: clean.length, cleanNet: clean.reduce((s, t) => s + t.net, 0), tagged, dm, dayList: days,
    };
  }
  // our own 0–100 blend; every part is listed under the score so it is never a black box
  function edge(a) {
    const c = (x) => Math.max(0, Math.min(100, x));
    const parts = [
      ["Win rate", c((a.winRate / 0.6) * 100), pct(a.winRate), "60% or better scores 100"],
      ["Profit factor", c(((Math.min(a.pf, 5) - 0.8) / (2.5 - 0.8)) * 100), isFinite(a.pf) ? a.pf.toFixed(2) : "∞", "2.5 or better scores 100"],
      ["Avg win ÷ avg loss", c((a.payoff / 2) * 100), a.payoff.toFixed(2), "2.0 or better scores 100"],
      ["Recovery factor", a.recovery == null ? 100 : c((a.recovery / 4) * 100), a.recovery == null ? "no drawdown" : a.recovery.toFixed(2), "net ÷ max drawdown; 4 or better scores 100"],
      ["Green days", c((a.dayWin / 0.6) * 100), pct(a.dayWin), "60% or better scores 100"],
    ];
    if (a.tagged) parts.push(["Clean trades", c((a.cleanN / Math.max(1, a.n)) * 100), pct(a.cleanN / Math.max(1, a.n)), "share of trades with no mistake tagged"]);
    return { score: Math.round(mean(parts.map((p) => p[1]))), parts };
  }

  // ------------------------------------------------------------------ filters
  const FKEY = "tfilt";
  const filt = () => Object.assign({ range: "all", sym: "", dir: "", acct: "", tag: "", from: "", to: "" }, A.store.get(FKEY, {}));
  function applyFilter(ts, f = filt()) {
    const now = new Date();
    const since = { "7d": addDays(now, -7), "30d": addDays(now, -30), "90d": addDays(now, -90), ytd: new Date(now.getFullYear(), 0, 1) }[f.range];
    return ts.filter((t) => {
      const d = tday(t.tIn);
      if (since && parseISO(d) < since) return false;
      if (f.range === "custom") { if (f.from && d < f.from) return false; if (f.to && d > f.to) return false; }
      if (f.sym && t.root !== f.sym) return false;
      if (f.dir && String(t.dir) !== f.dir) return false;
      if (f.acct && t.acct !== f.acct) return false;
      if (f.tag) { const m = DB.meta[t.id] || {}; const [k, v] = f.tag.split(":"); if (k === "setup" ? m.setup !== v : k === "mistake" ? !(m.mistakes || []).includes(v) : !(m.tags || []).includes(v)) return false; }
      return true;
    });
  }
  function filterBar(onChange) {
    const f = filt(), T = DB.trades;
    const syms = [...new Set(T.map((t) => t.root))].sort(), accts = [...new Set(T.map((t) => t.acct).filter(Boolean))].sort();
    const setups = [...new Set(Object.values(DB.meta).map((m) => m.setup).filter(Boolean))].sort(), tags = [...new Set(Object.values(DB.meta).flatMap((m) => m.tags || []))].sort(), mis = [...new Set(Object.values(DB.meta).flatMap((m) => m.mistakes || []))].sort();
    const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? "selected" : ""}>${esc(l)}</option>`;
    const html = `<div class="tr-filters"><div class="seg">${["7d", "30d", "90d", "ytd", "all", "custom"].map((r) => `<button data-r="${r}" class="${f.range === r ? "on" : ""}">${r === "custom" ? "Dates" : r.toUpperCase()}</button>`).join("")}</div>
      ${f.range === "custom" ? `<input type="date" id="ffrom" value="${esc(f.from)}"><input type="date" id="fto" value="${esc(f.to)}">` : ""}
      <select id="fsym"><option value="">All symbols</option>${syms.map((s) => opt(s, s, f.sym)).join("")}</select>
      <select id="fdir"><option value="">Long + short</option>${opt("1", "Long", f.dir)}${opt("-1", "Short", f.dir)}</select>
      ${accts.length > 1 ? `<select id="facct"><option value="">All accounts</option>${accts.map((s) => opt(s, s, f.acct)).join("")}</select>` : ""}
      ${setups.length + tags.length + mis.length ? `<select id="ftag"><option value="">Any setup or tag</option>${setups.map((s) => opt("setup:" + s, "Setup: " + s, f.tag)).join("")}${tags.map((s) => opt("tag:" + s, "Tag: " + s, f.tag)).join("")}${mis.map((s) => opt("mistake:" + s, "Mistake: " + s, f.tag)).join("")}</select>` : ""}
      ${f.sym || f.dir || f.acct || f.tag || f.range !== "all" ? `<button class="btn sm ghost" id="fclear">Clear</button>` : ""}</div>`;
    const wire = (root) => {
      const set = (k, v) => { const x = filt(); x[k] = v; A.store.set(FKEY, x); onChange(); };
      $$("[data-r]", root).forEach((b) => (b.onclick = () => set("range", b.dataset.r)));
      [["#fsym", "sym"], ["#fdir", "dir"], ["#facct", "acct"], ["#ftag", "tag"], ["#ffrom", "from"], ["#fto", "to"]].forEach(([id, k]) => { const el = $(id, root); if (el) el.onchange = (e) => set(k, e.target.value); });
      const c = $("#fclear", root); if (c) c.onclick = () => { A.store.set(FKEY, {}); onChange(); };
    };
    return { html, wire };
  }

  // ------------------------------------------------------------------ small charts
  function lineChart(points, { h = 200, w = 800, fmt = (v) => String(v), color = "var(--acc)", min: mn, max: mx, ref } = {}) {
    if (points.length < 2) return `<div class="empty">Not enough trades yet</div>`;
    const vs = points.map((p) => p.v), min = mn ?? Math.min(...vs), max = mx ?? Math.max(...vs), span = max - min || 1, pl = 48, pr = 8, pt = 10, pb = 22;
    const X = (i) => pl + (i / (points.length - 1)) * (w - pl - pr), Y = (v) => pt + (1 - (v - min) / span) * (h - pt - pb);
    let g = ""; for (let k = 0; k <= 4; k++) { const v = min + (span * k) / 4; g += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11">${esc(fmt(v))}</text>`; }
    const d = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
    const dots = points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="7" fill="transparent" data-tip="<b>${esc(p.label || "")}</b><br>${esc(fmt(p.v))}"/>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block">${g}${ref != null ? `<line x1="${pl}" x2="${w - pr}" y1="${Y(ref)}" y2="${Y(ref)}" stroke="var(--line2)" stroke-dasharray="4 4"/>` : ""}<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>${dots}</svg>`;
  }
  function scatter(pts, { h = 240, w = 800, xl = "", yl = "" } = {}) {
    if (!pts.length) return `<div class="empty">No data</div>`;
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = Math.min(0, ...xs), x1 = Math.max(0, ...xs), y0 = Math.min(0, ...ys), y1 = Math.max(0, ...ys);
    const pl = 56, pr = 10, pt = 10, pb = 30, X = (v) => pl + ((v - x0) / (x1 - x0 || 1)) * (w - pl - pr), Y = (v) => pt + (1 - (v - y0) / (y1 - y0 || 1)) * (h - pt - pb);
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block"><line x1="${pl}" x2="${w - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line2)"/><line x1="${X(0)}" x2="${X(0)}" y1="${pt}" y2="${h - pb}" stroke="var(--line2)"/>
      <text x="${w - pr}" y="${h - 8}" text-anchor="end" font-size="11">${esc(xl)} →</text><text x="${pl - 6}" y="${pt + 10}" text-anchor="end" font-size="11">${esc(yl)}</text>
      <text x="${pl - 6}" y="${Y(y1) + 4}" text-anchor="end" font-size="11">${esc(moneyTxt(Math.round(y1)))}</text><text x="${pl - 6}" y="${Y(y0) + 4}" text-anchor="end" font-size="11">${esc(moneyTxt(Math.round(y0)))}</text>
      ${pts.map((p) => `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="5" fill="${p.y >= 0 ? "var(--win)" : "var(--loss)"}" opacity=".75" data-tip="${esc(p.tip)}"/>`).join("")}</svg>`;
  }
  function heat(ts) {
    const g = {}; ts.forEach((t) => { const p = A.tzParts(new Date(t.tIn), ET); const k = p.wd + "|" + p.h; (g[k] ||= { net: 0, n: 0 }); g[k].net += t.net; g[k].n++; });
    const hours = [...new Set(ts.map((t) => A.tzParts(new Date(t.tIn), ET).h))].sort((a, b) => ((a + 6) % 24) - ((b + 6) % 24));
    if (!hours.length) return `<div class="empty">No trades</div>`;
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sun"].filter((d) => ts.some((t) => A.tzParts(new Date(t.tIn), ET).wd === d) || d !== "Sun");
    const mx = Math.max(1, ...Object.values(g).map((x) => Math.abs(x.net)));
    const hl = (h) => (h % 12 || 12) + (h < 12 ? "a" : "p");
    return `<div class="tr-heat" style="grid-template-columns:44px repeat(${hours.length},minmax(26px,1fr))"><span></span>${hours.map((h) => `<span class="hh">${hl(h)}</span>`).join("")}
      ${days.map((d) => `<span class="hd">${d}</span>${hours.map((h) => { const x = g[d + "|" + h]; return x ? `<i style="background:${x.net >= 0 ? "var(--win)" : "var(--loss)"};opacity:${(0.18 + 0.82 * Math.abs(x.net) / mx).toFixed(2)}" data-tip="<b>${d} ${hl(h)} ET</b><br>${esc(moneyTxt(x.net))} · ${x.n} trade${x.n > 1 ? "s" : ""}"></i>` : `<i class="e"></i>`; }).join("")}`).join("")}</div>`;
  }
  const tile = (l, v, s = "", c = "", tip = "") => `<div class="card stat" ${tip ? `title="${esc(tip)}"` : ""}><div class="l">${l}</div><div class="v ${c}">${v}</div><div class="s">${s}</div></div>`;
  const fx2 = (x, d = 2) => (x == null || !isFinite(x) ? (x === Infinity ? "∞" : "—") : x.toFixed(d));

  // ------------------------------------------------------------------ group reports
  const HOLD_B = [[0, 60, "< 1 min"], [60, 300, "1–5 min"], [300, 900, "5–15 min"], [900, 3600, "15–60 min"], [3600, 14400, "1–4 h"], [14400, Infinity, "4 h +"]];
  const DIMS = {
    symbol: ["Symbol", (t) => t.root], side: ["Long / short", (t) => (t.dir > 0 ? "Long" : "Short")],
    hour: ["Entry hour (ET)", (t) => { const h = A.tzParts(new Date(t.tIn), ET).h; return String(h).padStart(2, "0") + ":00"; }],
    weekday: ["Weekday", (t) => DOW[parseISO(tday(t.tIn)).getDay()]], session: ["Session", sessOf],
    hold: ["Holding time", (t) => (HOLD_B.find((b) => hold(t) >= b[0] && hold(t) < b[1]) || HOLD_B[0])[2]],
    size: ["Position size", (t) => t.qty + (t.qty === 1 ? " contract" : " contracts")],
    setup: ["Setup", (t) => DB.meta[t.id]?.setup || "No setup"], tag: ["Tag", (t) => DB.meta[t.id]?.tags || []],
    mistake: ["Mistake", (t) => ((DB.meta[t.id]?.mistakes || []).length ? DB.meta[t.id].mistakes : ["No mistake"])],
    month: ["Month", (t) => tday(t.tIn).slice(0, 7)], account: ["Account", (t) => t.acct || "—"], result: ["Result", (t) => ({ win: "Win", loss: "Loss", be: "Breakeven" })[res(t)]],
  };
  const ORDER = { weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], session: ["Asia", "London", "NY pre-open", "NY AM", "NY lunch", "NY PM", "After hours", "Other"], hold: HOLD_B.map((b) => b[2]) };
  function groupBy(ts, dim) {
    const fn = DIMS[dim][1], g = {};
    ts.forEach((t) => { let k = fn(t); (Array.isArray(k) ? (k.length ? k : ["Untagged"]) : [k]).forEach((x) => (g[x] ||= []).push(t)); });
    let rows = Object.entries(g).map(([k, a]) => ({ k, a, s: analyze(a) }));
    if (ORDER[dim]) rows.sort((x, y) => ORDER[dim].indexOf(x.k) - ORDER[dim].indexOf(y.k));
    else if (dim === "hour" || dim === "month") rows.sort((x, y) => (x.k < y.k ? -1 : 1));
    else if (dim === "size") rows.sort((x, y) => parseFloat(x.k) - parseFloat(y.k));
    else rows.sort((x, y) => y.s.net - x.s.net);
    return rows;
  }
  function groupTable(rows) {
    return `<div style="overflow-x:auto"><table class="tbl"><thead><tr><th></th><th class="r">Trades</th><th class="r">Win rate</th><th class="r">Net</th><th class="r">Avg</th><th class="r">Profit factor</th><th class="r">Avg hold</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${esc(r.k)}</td><td class="r num">${r.s.n}</td><td class="r num">${pct(r.s.winRate)}</td><td class="r num ${cls(r.s.net)}">${money(r.s.net, { dec: 0 })}</td><td class="r num ${cls(r.s.exp)}">${money(r.s.exp, { dec: 0 })}</td><td class="r num">${fx2(r.s.pf)}</td><td class="r num">${fmtHold(r.s.avgHold)}</td></tr>`).join("")}</tbody></table></div>`;
  }

  // ------------------------------------------------------------------ daily totals feed the rest of the dashboard
  function applyDays() {
    const R = A.RAW;
    R.journal = (R.journal || []).filter((e) => !e._csv);
    R.journal.forEach((e) => { if ("_pf0" in e) { e.pnlFormula = e._pf0; delete e._pf0; } });
    if (DB.cfg.useForDays !== false && DB.trades.length) {
      const dm = dayMap(DB.trades);
      for (const [d, v] of Object.entries(dm)) {
        const net = Math.round(v.net * 100) / 100, ex = R.journal.find((e) => e.date === d && !e.fwPush);
        if (ex) { ex._pf0 = ex.pnlFormula; ex.pnlFormula = net; }
        else R.journal.push({ _csv: true, id: "csv-" + d, date: d, title: `${net >= 0 ? "+" : "-"}$${Math.abs(net).toFixed(2)} · ${v.n} trade${v.n > 1 ? "s" : ""} (imported)`, pnlFormula: net, blocks: [], outcome: [] });
      }
    }
    A.buildJournal();
  }
  A.dayTradesHTML = (date) => {
    const ts = DB.trades.filter((t) => tday(t.tIn) === date).sort((a, b) => a.tIn - b.tIn);
    if (!ts.length) return "";
    const s = analyze(ts);
    return `<div class="card" style="padding:14px 16px;margin-bottom:16px"><div class="between"><div class="kicker">Imported trades · ${ts.length}</div><span class="mut" style="font-size:13px">${pct(s.winRate)} win rate · fees ${moneyTxt(-s.fees)}</span></div>
      <table class="tbl" style="margin-top:8px"><tbody>${ts.map((t) => `<tr data-trade="${t.id}" style="cursor:pointer"><td class="num">${esc(etTime(t.tIn))}</td><td>${esc(t.root)} <span class="chip ${t.dir > 0 ? "win" : "loss"}">${t.dir > 0 ? "Long" : "Short"} ${t.qty}</span></td><td class="r num">${fmtHold(hold(t))}</td><td class="r num ${cls(t.net)}">${money(t.net)}</td></tr>`).join("")}</tbody></table></div>`;
  };
  document.addEventListener("click", (e) => { const r = e.target.closest("[data-trade]"); if (r) openTrade(r.dataset.trade); });

  // ------------------------------------------------------------------ import UI
  function readFiles(files) {
    const list = [...files].filter((f) => /\.(csv|txt|tsv)$/i.test(f.name) || /csv|text/.test(f.type));
    if (!list.length) return A.toast("Choose a .csv file exported from your platform");
    Promise.all(list.map((f) => f.text().then((t) => ({ name: f.name, rows: parseCSV(t) })))).then((files) => preview(files));
  }
  function preview(files, opts = {}) {
    const results = files.map((f) => ({ ...f, r: importRows(f.rows, opts[f.name] || {}) }));
    const bad = results.filter((x) => !x.r.format);
    if (bad.length) return mapper(bad[0], files, opts);
    const known = new Set(DB.trades.map((t) => t.id));
    const cfg = { commission: opts.commission ?? DB.cfg.commission ?? 0, pv: opts.pv || {} };
    const all = results.flatMap((x) => finish(x.r.trades, cfg).map((t) => ({ ...t, _file: x.name })));
    const fresh = [], seen = new Set(); let dup = 0;
    all.forEach((t) => { if (known.has(t.id) || seen.has(t.id)) dup++; else { seen.add(t.id); fresh.push(t); } });
    const needPv = [...new Set(results.flatMap((x) => x.r.needPv))].filter((r) => !cfg.pv[r] && !pvOf(r));
    const noFees = results.some((x) => x.r.trades.length && !x.r.trades.some((t) => t.feesKnown));
    const s = analyze(fresh), days = [...new Set(fresh.map((t) => tday(t.tIn)))].sort();
    const accts = [...new Set(fresh.map((t) => t.acct).filter(Boolean))];
    A.openDrawer(`<header><div style="flex:1"><div class="kicker">Import trades</div><h2 style="margin:6px 0 4px">${fresh.length} new trade${fresh.length === 1 ? "" : "s"}</h2>
      <div class="mut" style="font-size:14px">${results.map((x) => `${esc(x.name)} · ${esc(x.r.format.name)}`).join("<br>")}</div></div><button class="x" data-close aria-label="Close">${ICONS.x}</button></header>
      <div class="body">
        ${needPv.length ? `<div class="banner"><b>Point value needed.</b> Enter the dollar value of one full point for ${needPv.map(esc).join(", ")} (for example NQ = 20, MNQ = 2, ES = 50, MES = 5).${needPv.map((r) => `<div class="field" style="margin-top:10px"><span>${esc(r)} — $ per point</span><input type="number" step="any" data-pv="${esc(r)}"></div>`).join("")}<button class="btn sm" id="pvGo" style="margin-top:6px">Recalculate</button></div>` : ""}
        <div class="grid g2" style="gap:10px">${tile("Net P&L", money(s.net), `gross ${moneyTxt(s.gross)} · fees ${moneyTxt(-s.fees)}`, cls(s.net))}${tile("Trades", String(s.n), `${s.wins}W · ${s.losses}L · ${s.be} BE`)}
          ${tile("Dates", days.length ? `<span style="font-size:.6em">${esc(fmtDate(days[0]))} → ${esc(fmtDate(days.at(-1)))}</span>` : "—", `${days.length} trading days`)}${tile("Skipped", String(dup + results.reduce((a, x) => a + x.r.skipped, 0)), `${dup} already imported · ${results.reduce((a, x) => a + x.r.skipped, 0)} unreadable rows${results.some((x) => x.r.open) ? ` · ${results.reduce((a, x) => a + x.r.open, 0)} position(s) still open` : ""}`)}</div>
        <p class="mut" style="font-size:13px">Check the net and gross against your platform before importing. Times are read in this computer's time zone unless the file includes one; trades after 6pm ET count toward the next session, like the futures exchange does.</p>
        <div class="field"><span>Account name ${accts.length ? `(file says: ${esc(accts.join(", "))})` : "(optional)"}</span><input type="text" id="impAcct" placeholder="e.g. Topstep 50K" value="${esc(opts.account || "")}"></div>
        ${noFees ? `<div class="field"><span>This file has no fees. Commission + fees per contract, round trip ($)</span><input type="number" step="any" id="impComm" value="${cfg.commission || ""}" placeholder="e.g. 4.12 for NQ"></div>` : ""}
        ${results.some((x) => x.r.format.kind === "trades" && x.r.format.id !== "ninja" && x.r.cols.pnl != null && (x.r.cols.fees || []).length) ? `<label class="switch">The P&L column already has fees taken off<input type="checkbox" id="impNet" ${results[0].r.format.id === "topstepx" ? "" : "checked"}></label>` : ""}
        <div style="overflow-x:auto;margin-top:10px"><table class="tbl"><thead><tr><th>Day</th><th>Time ET</th><th>Symbol</th><th>Side</th><th class="r">Qty</th><th class="r">Entry</th><th class="r">Exit</th><th class="r">Net</th></tr></thead><tbody>
          ${fresh.slice(0, 12).map((t) => `<tr><td>${esc(fmtDate(tday(t.tIn)))}</td><td class="num">${esc(etTime(t.tIn))}</td><td>${esc(t.root)}</td><td>${t.dir > 0 ? "Long" : "Short"}</td><td class="r num">${t.qty}</td><td class="r num">${px(t.entry)}</td><td class="r num">${px(t.exit)}</td><td class="r num ${cls(t.net)}">${money(t.net)}</td></tr>`).join("")}</tbody></table>${fresh.length > 12 ? `<p class="mut" style="font-size:13px">…and ${fresh.length - 12} more</p>` : ""}</div>
        <div class="row" style="margin-top:16px"><button class="btn primary" id="impGo" ${fresh.length ? "" : "disabled"}>Import ${fresh.length} trade${fresh.length === 1 ? "" : "s"}</button><button class="btn ghost" id="impMap">Map columns myself</button></div>
      </div>`, (d) => {
      const again = (extra) => preview(files, Object.assign({}, opts, extra));
      const pvGo = $("#pvGo", d); if (pvGo) pvGo.onclick = () => { const pv = Object.assign({}, opts.pv); $$("[data-pv]", d).forEach((i) => { if (+i.value) pv[i.dataset.pv] = +i.value; }); again({ pv }); };
      const comm = $("#impComm", d); if (comm) comm.onchange = () => again({ commission: +comm.value || 0 });
      const net = $("#impNet", d); if (net) net.onchange = () => { const o = {}; files.forEach((f) => (o[f.name] = Object.assign({}, opts[f.name], { pnlNet: net.checked }))); again(o); };
      $("#impAcct", d).onchange = (e) => { const o = { account: e.target.value.trim() }; files.forEach((f) => (o[f.name] = Object.assign({}, opts[f.name], { account: e.target.value.trim() }))); again(o); };
      $("#impMap", d).onclick = () => mapper(results[0], files, opts);
      $("#impGo", d).onclick = () => {
        const id = "imp" + Date.now();
        fresh.forEach((t) => { t.imp = id; delete t._file; });
        Object.assign(DB.cfg.pv, cfg.pv); if (opts.commission != null) DB.cfg.commission = opts.commission;
        DB.trades.push(...fresh); DB.imports.push({ id, at: Date.now(), files: files.map((f) => f.name), format: results.map((x) => x.r.format.name).join(", "), n: fresh.length });
        persist(true); applyDays(); A.closeDrawer(); A.toast(`${fresh.length} trades imported`); A.route();
      };
    });
  }
  function mapper(x, files, opts) {
    const { H } = splitHeader(x.rows), guess = findCols(H), cur = opts[x.name]?.map || { kind: guess.entry != null ? "trades" : "fills", cols: guess };
    const sel = (k, label, need) => `<div class="field"><span>${label}${need ? "" : " (optional)"}</span><select data-col="${k}"><option value="-1">—</option>${H.map((h, i) => `<option value="${i}" ${cur.cols[k] === i ? "selected" : ""}>${esc(h || "column " + (i + 1))}</option>`).join("")}</select></div>`;
    const trades = cur.kind === "trades";
    A.openDrawer(`<header><div style="flex:1"><div class="kicker">${esc(x.name)}</div><h2 style="margin:6px 0 4px">Match the columns</h2><div class="mut" style="font-size:14px">${x.r?.format ? "Adjust what was detected." : "This file's layout wasn't recognised. Tell the importer which column is which."}</div></div><button class="x" data-close aria-label="Close">${ICONS.x}</button></header>
      <div class="body"><div class="seg" id="mkind"><button data-k="trades" class="${trades ? "on" : ""}">One row per trade</button><button data-k="fills" class="${trades ? "" : "on"}">One row per fill / order</button></div>
        <div class="grid g2" style="gap:0 14px;margin-top:14px">
          ${sel("sym", "Symbol / contract", 1)}${sel("side", trades ? "Long or short" : "Buy or sell", !trades ? 1 : 0)}${sel("qty", "Quantity", 1)}
          ${trades ? sel("entry", "Entry price", 1) + sel("exit", "Exit price", 1) + sel("tIn", "Entry time", 1) + sel("tOut", "Exit time", 0) + sel("pnl", "P&L", 0) : sel("price", "Fill price", 1) + sel("time", "Fill time", 1) + sel("status", "Status", 0)}
          ${sel("date", "Date (if the time column has no date)", 0)}${sel("acct", "Account", 0)}</div>
        <div class="field"><span>Fee columns (hold ⌘ or Ctrl to pick several)</span><select multiple size="4" id="mfees">${H.map((h, i) => `<option value="${i}" ${(cur.cols.fees || []).includes(i) ? "selected" : ""}>${esc(h || "column " + (i + 1))}</option>`).join("")}</select></div>
        <div class="kicker" style="margin-top:8px">First rows of the file</div>
        <div style="overflow-x:auto"><table class="tbl" style="font-size:12px"><thead><tr>${H.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${splitHeader(x.rows).body.slice(0, 4).map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <button class="btn primary" id="mgo" style="margin-top:14px">Preview import</button></div>`, (d) => {
      const read = () => { const cols = {}; $$("[data-col]", d).forEach((s) => { if (+s.value >= 0) cols[s.dataset.col] = +s.value; }); cols.fees = [...$("#mfees", d).selectedOptions].map((o) => +o.value); return cols; };
      $$("[data-k]", d).forEach((b) => (b.onclick = () => { const o = Object.assign({}, opts); o[x.name] = Object.assign({}, o[x.name], { map: { kind: b.dataset.k, cols: read() } }); mapper(x, files, o); }));
      $("#mgo", d).onclick = () => { const o = Object.assign({}, opts); o[x.name] = Object.assign({}, o[x.name], { map: { kind: trades ? "trades" : "fills", cols: read() } }); preview(files, o); };
    });
  }

  // ------------------------------------------------------------------ trade drawer
  const MISTAKES = ["Early entry", "Late entry", "Chased", "No stop", "Moved stop", "Oversized", "Revenge trade", "FOMO", "Cut winner early", "Held loser", "Traded the news", "Outside killzone", "Against bias", "Overtraded", "Broke a rule"];
  const SETUPS = ["10am 4H PO3", "Reversal", "Continuation", "Double Purge / Delayed Reversal", "2pm 4H PO3", "Asia 6pm", "Other"];
  function openTrade(id) {
    const t = DB.trades.find((x) => x.id === id); if (!t) return;
    const m = meta(id), r = rOf(t);
    const setups = [...new Set(SETUPS.concat(Object.values(DB.meta).map((x) => x.setup).filter(Boolean)))];
    const allTags = [...new Set(Object.values(DB.meta).flatMap((x) => x.tags || []))];
    A.openDrawer(`<header><div style="flex:1"><div class="kicker">${esc(fmtDate(tday(t.tIn), { weekday: "long", month: "long", day: "numeric", year: "numeric" }))} · ${esc(etTime(t.tIn))} ET${t.acct ? " · " + esc(t.acct) : ""}</div>
      <h2 class="num ${cls(t.net)}" style="margin:6px 0 8px">${money(t.net)}</h2><div class="chips"><span class="chip">${esc(t.sym)}</span><span class="chip ${t.dir > 0 ? "win" : "loss"}">${t.dir > 0 ? "Long" : "Short"} ${t.qty}</span><span class="chip">${fmtHold(hold(t))}</span>${r != null ? `<span class="chip acc">${r.toFixed(2)}R</span>` : ""}</div></div>
      <button class="btn sm" data-dayopen="${tday(t.tIn)}">Day</button><button class="x" data-close aria-label="Close">${ICONS.x}</button></header>
      <div class="body">
        <div class="grid g3" style="gap:10px">${tile("Entry", px(t.entry), esc(etTime(t.tIn)) + " ET")}${tile("Exit", px(t.exit), esc(etTime(t.tOut)) + " ET")}${tile("Points", fx2(t.pts, 2), t.pv ? "$" + t.pv + " a point" : "")}
          ${tile("Gross", money(t.gross), "", cls(t.gross))}${tile("Fees", money(-t.fees), "")}${t.mae != null ? tile("MAE / MFE", `<span style="font-size:.7em"><span class="loss">${money(t.mae, { dec: 0 })}</span> / <span class="win">${money(t.mfe, { dec: 0 })}</span></span>`, "worst / best open P&L") : tile("R multiple", r != null ? r.toFixed(2) + "R" : "—", "set the planned risk below")}</div>
        <div class="grid g2" style="gap:0 14px;margin-top:12px">
          <div class="field"><span>Setup</span><input type="text" id="tSetup" list="tSetups" value="${esc(m.setup)}" placeholder="e.g. 10am 4H PO3"><datalist id="tSetups">${setups.map((s) => `<option value="${esc(s)}">`).join("")}</datalist></div>
          <div class="field"><span>Planned risk ($) for R</span><input type="number" step="any" id="tRisk" value="${m.risk ?? ""}" placeholder="e.g. 250"></div></div>
        <div class="field"><span>Tags (comma separated)</span><input type="text" id="tTags" list="tTagList" value="${esc((m.tags || []).join(", "))}" placeholder="A+, trend day, news"><datalist id="tTagList">${allTags.map((s) => `<option value="${esc(s)}">`).join("")}</datalist></div>
        <div class="kicker" style="margin:6px 0 8px">Mistakes</div><div class="chips" id="tMis">${[...new Set(MISTAKES.concat(m.mistakes || []))].map((x) => `<button class="chip ${(m.mistakes || []).includes(x) ? "loss" : ""}" data-mis="${esc(x)}" style="cursor:pointer;border:0">${esc(x)}</button>`).join("")}</div>
        <div class="kicker" style="margin:16px 0 8px">Execution rating</div><div class="tr-stars" id="tStars">${[1, 2, 3, 4, 5].map((i) => `<button data-st="${i}" class="${i <= (m.rating || 0) ? "on" : ""}" aria-label="${i} stars">★</button>`).join("")}</div>
        <div class="field" style="margin-top:14px"><span>Notes</span><textarea id="tNotes" rows="5" placeholder="What did you see? What would you do again?">${esc(m.notes)}</textarea></div>
        <div class="kicker" style="margin:6px 0 8px">Screenshots</div><div class="tr-shots">${(m.shots || []).map((u, i) => `<span><img src="${esc(u)}" data-lb loading="lazy"><button data-rmshot="${i}" aria-label="Remove">×</button></span>`).join("")}</div>
        <div class="row" style="margin-top:8px"><label class="btn sm">Add picture<input type="file" id="tShot" accept="image/*" multiple hidden></label><input type="url" id="tShotUrl" placeholder="…or paste a TradingView link" style="flex:1;min-width:160px"></div>
        <div class="row" style="margin-top:22px"><button class="btn sm ghost" id="tDel" style="color:var(--loss)">Delete trade</button></div>
      </div>`, (d) => {
      const save = () => { persist(); };
      $("#tSetup", d).onchange = (e) => { m.setup = e.target.value.trim(); save(); };
      $("#tRisk", d).onchange = (e) => { m.risk = +e.target.value > 0 ? +e.target.value : null; save(); openTrade(id); };
      $("#tTags", d).onchange = (e) => { m.tags = [...new Set(e.target.value.split(",").map((x) => x.trim()).filter(Boolean))]; save(); };
      $("#tNotes", d).oninput = (e) => { m.notes = e.target.value; save(); };
      $$("[data-mis]", d).forEach((b) => (b.onclick = () => { const k = b.dataset.mis; m.mistakes = (m.mistakes || []).includes(k) ? m.mistakes.filter((x) => x !== k) : [...(m.mistakes || []), k]; b.classList.toggle("loss"); save(); }));
      $$("[data-st]", d).forEach((b) => (b.onclick = () => { m.rating = m.rating === +b.dataset.st ? 0 : +b.dataset.st; $$("[data-st]", d).forEach((x) => x.classList.toggle("on", +x.dataset.st <= m.rating)); save(); }));
      $$("[data-rmshot]", d).forEach((b) => (b.onclick = () => { m.shots.splice(+b.dataset.rmshot, 1); save(); openTrade(id); }));
      $("#tShotUrl", d).onchange = (e) => { const u = e.target.value.trim(); if (/^https?:\/\//.test(u)) { m.shots = [...(m.shots || []), u]; save(); openTrade(id); } };
      $("#tShot", d).onchange = async (e) => {
        for (const f of e.target.files) {
          if (A.SERVER) { try { const r = await fetch("/api/upload", { method: "POST", headers: { "Content-Type": f.type }, body: f }); const j = await r.json(); if (j.url) m.shots = [...(m.shots || []), j.url]; continue; } catch {} }
          A.toast("Pictures upload through the dashboard server (http://localhost:4848)");
        }
        save(); openTrade(id);
      };
      const dayBtn = $("[data-dayopen]", d); if (dayBtn) dayBtn.onclick = () => { A.closeDrawer(); setTimeout(() => A.openDay(dayBtn.dataset.dayopen), 220); };
      $("#tDel", d).onclick = () => { if (!confirm("Delete this trade from the journal?")) return; DB.trades = DB.trades.filter((x) => x.id !== id); delete DB.meta[id]; persist(true); applyDays(); A.closeDrawer(); A.route(); };
    });
  }
  function addTrade() {
    const today = iso(new Date());
    A.openDrawer(`<header><div style="flex:1"><div class="kicker">Manual entry</div><h2 style="margin:6px 0 0">Add a trade</h2></div><button class="x" data-close aria-label="Close">${ICONS.x}</button></header>
      <div class="body"><div class="grid g2" style="gap:0 14px">
        <div class="field"><span>Date</span><input type="date" id="mDate" value="${today}"></div><div class="field"><span>Symbol</span><input type="text" id="mSym" value="NQ" placeholder="NQ, MNQ, ES…"></div>
        <div class="field"><span>Entry time (ET)</span><input type="time" id="mIn" value="10:00"></div><div class="field"><span>Exit time (ET)</span><input type="time" id="mOut" value="10:30"></div>
        <div class="field"><span>Side</span><select id="mDir"><option value="1">Long</option><option value="-1">Short</option></select></div><div class="field"><span>Contracts</span><input type="number" id="mQty" value="1" min="1"></div>
        <div class="field"><span>Entry price</span><input type="number" step="any" id="mEntry"></div><div class="field"><span>Exit price</span><input type="number" step="any" id="mExit"></div>
        <div class="field"><span>Fees ($)</span><input type="number" step="any" id="mFees" value="0"></div><div class="field"><span>Account</span><input type="text" id="mAcct" placeholder="optional"></div></div>
        <button class="btn primary" id="mGo">Add trade</button></div>`, (d) => {
      $("#mGo", d).onclick = () => {
        const g = (k) => $("#" + k, d).value, sym = g("mSym").trim(), root = rootOf(sym), pv = pvOf(root);
        if (!pv) return A.toast(`Unknown contract ${root}. Use NQ, MNQ, ES, MES, YM, RTY, CL, GC…`);
        // ET wall-clock to a timestamp: find the offset that New York had on that date
        const toTs = (date, hm) => { const guess = Date.parse(`${date}T${hm}:00Z`); const p = A.tzParts(new Date(guess), ET); const off = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi) - guess; return guess - off; };
        const tIn = toTs(g("mDate"), g("mIn")), tOut = Math.max(tIn, toTs(g("mDate"), g("mOut"))), dir = +g("mDir"), qty = +g("mQty") || 1, entry = +g("mEntry"), exit = +g("mExit");
        if (!entry || !exit) return A.toast("Enter the entry and exit prices");
        const t = finish([{ acct: g("mAcct").trim(), sym, root, dir, qty, entry, exit, tIn, tOut, pts: dir * (exit - entry), pv, gross: dir * (exit - entry) * qty * pv, fees: +g("mFees") || 0, mae: null, mfe: null, feesKnown: true }])[0];
        t.imp = "manual";
        if (DB.trades.some((x) => x.id === t.id)) return A.toast("That trade is already in the journal");
        DB.trades.push(t); persist(true); applyDays(); A.closeDrawer(); A.toast("Trade added"); A.route();
      };
    });
  }
  function exportCSV(ts) {
    const head = ["Trading day", "Entry time", "Exit time", "Account", "Symbol", "Side", "Qty", "Entry", "Exit", "Points", "Gross", "Fees", "Net", "R", "Setup", "Tags", "Mistakes", "Rating", "Notes"];
    const q = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = ts.map((t) => { const m = DB.meta[t.id] || {}; return [tday(t.tIn), new Date(t.tIn).toISOString(), new Date(t.tOut).toISOString(), t.acct, t.sym, t.dir > 0 ? "Long" : "Short", t.qty, t.entry, t.exit, t.pts?.toFixed(2), t.gross?.toFixed(2), t.fees?.toFixed(2), t.net?.toFixed(2), rOf(t)?.toFixed(2) ?? "", m.setup || "", (m.tags || []).join("; "), (m.mistakes || []).join("; "), m.rating || "", m.notes || ""]; });
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([[head, ...rows].map((r) => r.map(q).join(",")).join("\n")], { type: "text/csv" })); a.download = "ar15nq-trades.csv"; a.click();
  }

  // ------------------------------------------------------------------ Trades page
  A.VIEWS.trades = (main) => {
    const sort = A.store.get("tsort", { k: "tIn", d: -1 });
    const ts = applyFilter(DB.trades);
    const s = analyze(ts);
    const fb = filterBar(() => A.route());
    const keyFn = { tIn: (t) => t.tIn, sym: (t) => t.root, dir: (t) => t.dir, qty: (t) => t.qty, hold: hold, net: (t) => t.net, r: (t) => rOf(t) ?? -1e9, setup: (t) => DB.meta[t.id]?.setup || "" }[sort.k] || ((t) => t.tIn);
    const list = ts.slice().sort((a, b) => (keyFn(a) < keyFn(b) ? -1 : keyFn(a) > keyFn(b) ? 1 : 0) * sort.d);
    let shown = 100;
    const th = (k, l, r) => `<th class="${r ? "r" : ""}" data-sort="${k}">${l}${sort.k === k ? (sort.d > 0 ? " ↑" : " ↓") : ""}</th>`;
    const row = (t) => { const m = DB.meta[t.id] || {}, r = rOf(t); return `<tr data-trade="${t.id}"><td><input type="checkbox" data-pick="${t.id}" aria-label="Select"></td><td>${esc(fmtDate(tday(t.tIn), { month: "short", day: "numeric", year: "2-digit" }))}</td><td class="num">${esc(etTime(t.tIn))}</td><td><b>${esc(t.root)}</b></td><td><span class="chip ${t.dir > 0 ? "win" : "loss"}">${t.dir > 0 ? "Long" : "Short"}</span></td><td class="r num">${t.qty}</td><td class="r num">${px(t.entry)}</td><td class="r num">${px(t.exit)}</td><td class="r num">${fmtHold(hold(t))}</td><td class="r num ${cls(t.net)}">${money(t.net)}</td><td class="r num">${r != null ? r.toFixed(1) + "R" : ""}</td><td>${m.setup ? `<span class="chip acc">${esc(m.setup)}</span>` : ""}${(m.tags || []).map((x) => `<span class="chip">${esc(x)}</span>`).join("")}${(m.mistakes || []).length ? `<span class="chip loss">${m.mistakes.length} mistake${m.mistakes.length > 1 ? "s" : ""}</span>` : ""}${m.notes || (m.shots || []).length ? `<span class="dim" title="Notes or screenshots">✎</span>` : ""}</td></tr>`; };
    main.innerHTML = A.topbar("Trades", "Every trade from your platform exports, with your setup, tags, mistakes, notes and screenshots.",
      `<label class="btn primary">${ICONS.plus}Import CSV<input type="file" id="tFile" accept=".csv,.txt,.tsv,text/csv" multiple hidden></label><button class="btn" id="tAdd">Add trade</button>${DB.trades.length ? `<button class="btn ghost" id="tExp">${ICONS.download}Export</button>` : ""}`) +
      (DB.trades.length ? `${fb.html}
      <div class="grid g6 mt">${tile("Net P&L", money(s.net, { dec: 0 }), `${s.n} trades · fees ${moneyTxt(-s.fees, 0)}`, cls(s.net))}${tile("Win rate", pct(s.winRate), `${s.wins}W · ${s.losses}L · ${s.be} BE`)}${tile("Profit factor", fx2(s.pf), "gross win ÷ gross loss")}${tile("Expectancy", money(s.exp, { dec: 0 }), "per trade", cls(s.exp))}${tile("Avg win / loss", `<span style="font-size:.7em"><span class="win">${money(s.avgW, { dec: 0 })}</span> / <span class="loss">${money(s.avgL, { dec: 0 })}</span></span>`, `ratio ${fx2(s.payoff)}`)}${tile("Avg hold", fmtHold(s.avgHold), `wins ${fmtHold(s.holdW)} · losses ${fmtHold(s.holdL)}`)}</div>
      <div class="card mt"><div class="between" style="flex-wrap:wrap;gap:8px;margin-bottom:10px"><h3 style="margin:0">${list.length} trade${list.length === 1 ? "" : "s"}</h3><div class="row" id="bulk" hidden><input type="text" id="bulkTag" placeholder="Tag or setup:Name" style="width:200px"><button class="btn sm" id="bulkGo">Apply to selected</button><button class="btn sm ghost" id="bulkDel" style="color:var(--loss)">Delete selected</button></div></div>
        <div style="overflow-x:auto"><table class="tbl tr-tbl"><thead><tr><th><input type="checkbox" id="pickAll" aria-label="Select all"></th>${th("tIn", "Day")}<th>Time ET</th>${th("sym", "Symbol")}${th("dir", "Side")}${th("qty", "Qty", 1)}<th class="r">Entry</th><th class="r">Exit</th>${th("hold", "Hold", 1)}${th("net", "Net", 1)}${th("r", "R", 1)}${th("setup", "Setup · tags")}</tr></thead><tbody id="tBody">${list.slice(0, shown).map(row).join("")}</tbody></table></div>
        ${list.length > shown ? `<button class="btn sm" id="tMore" style="margin-top:12px">Show more</button>` : ""}</div>
      <div class="card mt"><h3>Imports <span class="r">${DB.imports.length}</span></h3>${DB.imports.slice().reverse().map((x) => `<div class="between" style="padding:8px 0;border-bottom:1px solid var(--line);gap:10px"><span><b>${esc(x.files.join(", "))}</b><br><span class="mut" style="font-size:13px">${esc(x.format)} · ${x.n} trades · ${esc(new Date(x.at).toLocaleString())}</span></span><button class="btn sm ghost" data-undo="${x.id}">Remove this import</button></div>`).join("") || `<p class="mut">Manual trades only.</p>`}
        <div class="grid g3" style="margin-top:14px;gap:0 14px"><div class="field"><span>Breakeven band per trade ($)</span><input type="number" id="cBe" value="${DB.cfg.beTrade ?? 10}"></div><div class="field"><span>Default commission per contract, round trip ($)</span><input type="number" step="any" id="cComm" value="${DB.cfg.commission || 0}"></div>
        <label class="switch" style="align-self:center">Use imported P&L on the Calendar, Today and P&L card<input type="checkbox" id="cDays" ${DB.cfg.useForDays !== false ? "checked" : ""}></label></div></div>`
      : `<div class="card tr-drop" id="tDrop"><div style="font:700 22px var(--font-display)">Drop your trade CSV here</div><p class="mut" style="max-width:640px;margin:10px auto 18px">Export trades or fills from your platform and drop the file here. Recognised automatically: NinjaTrader (Trade Performance → Trades), Tradovate (Performance report and Orders), TopstepX (Trades export), Rithmic R|Trader (Completed orders) and most other trade or fill lists. Anything else, you match the columns once.</p><label class="btn primary">Choose a file<input type="file" id="tFile2" accept=".csv,.txt,.tsv,text/csv" multiple hidden></label></div>`);
    A.wireTopbar(main); fb.wire(main); A.bindTips(main);
    $("#tFile", main).onchange = (e) => readFiles(e.target.files);
    const f2 = $("#tFile2", main); if (f2) f2.onchange = (e) => readFiles(e.target.files);
    $("#tAdd", main).onclick = addTrade;
    const ex = $("#tExp", main); if (ex) ex.onclick = () => exportCSV(list);
    main.ondragover = (e) => { e.preventDefault(); main.classList.add("dragging"); };
    main.ondragleave = (e) => { if (e.target === main) main.classList.remove("dragging"); };
    main.ondrop = (e) => { e.preventDefault(); main.classList.remove("dragging"); if (e.dataTransfer.files.length) readFiles(e.dataTransfer.files); };
    if (!DB.trades.length) return;
    $$("[data-sort]", main).forEach((h) => (h.onclick = () => { A.store.set("tsort", { k: h.dataset.sort, d: sort.k === h.dataset.sort ? -sort.d : -1 }); A.route(); }));
    const more = $("#tMore", main); if (more) more.onclick = () => { shown += 200; $("#tBody", main).innerHTML = list.slice(0, shown).map(row).join(""); if (shown >= list.length) more.remove(); };
    const picked = () => $$("[data-pick]:checked", main).map((c) => c.dataset.pick);
    main.addEventListener("click", (e) => { if (e.target.matches("[data-pick], #pickAll")) e.stopPropagation(); }, true);
    main.addEventListener("change", (e) => { if (e.target.matches("[data-pick], #pickAll")) { if (e.target.id === "pickAll") $$("[data-pick]", main).forEach((c) => (c.checked = e.target.checked)); $("#bulk", main).hidden = !picked().length; } });
    $("#bulkGo", main).onclick = () => { const v = $("#bulkTag", main).value.trim(); if (!v) return; picked().forEach((id) => { const m = meta(id); if (/^setup:/i.test(v)) m.setup = v.slice(6).trim(); else m.tags = [...new Set([...(m.tags || []), v])]; }); persist(); A.route(); };
    $("#bulkDel", main).onclick = () => { const ids = new Set(picked()); if (!confirm(`Delete ${ids.size} trade(s)?`)) return; DB.trades = DB.trades.filter((t) => !ids.has(t.id)); ids.forEach((id) => delete DB.meta[id]); persist(true); applyDays(); A.route(); };
    $$("[data-undo]", main).forEach((b) => (b.onclick = () => { const x = DB.imports.find((i) => i.id === b.dataset.undo); if (!confirm(`Remove the ${x.n} trades from this import?`)) return; const gone = new Set(DB.trades.filter((t) => t.imp === x.id).map((t) => t.id)); DB.trades = DB.trades.filter((t) => !gone.has(t.id)); gone.forEach((id) => delete DB.meta[id]); DB.imports = DB.imports.filter((i) => i.id !== x.id); persist(true); applyDays(); A.route(); }));
    $("#cBe", main).onchange = (e) => { DB.cfg.beTrade = Math.max(0, +e.target.value || 0); persist(); A.route(); };
    $("#cComm", main).onchange = (e) => { DB.cfg.commission = Math.max(0, +e.target.value || 0); persist(); A.toast("Used for future imports that have no fees"); };
    $("#cDays", main).onchange = (e) => { DB.cfg.useForDays = e.target.checked; persist(); applyDays(); };
  };

  // ------------------------------------------------------------------ Analytics (trades)
  const legacy = A.VIEWS.analytics;
  A.VIEWS.analytics = (main, rest) => {
    const tab = ["overview", "reports", "risk", "journal"].includes(rest[0]) ? rest[0] : "overview";
    if (!DB.trades.length || tab === "journal") {
      legacy(main, tab === "journal" ? rest.slice(1) : rest);
      const tb = $(".topbar", main);
      if (tb) {
        $$(".seg button", tb).forEach((b) => { const r = b.textContent.toLowerCase(); b.removeAttribute("onclick"); b.onclick = () => (location.hash = "#analytics/journal/" + r); });
        tb.insertAdjacentHTML("afterend", DB.trades.length ? tabsHTML("journal") : `<div class="banner">These numbers come from your Notion journal days. <a href="#trades">Import a trade CSV</a> for per-trade analytics: profit factor, expectancy, drawdown, Sharpe, MAE/MFE, setups, mistakes and time-of-day reports.</div>`);
      }
      return;
    }
    const ts = applyFilter(DB.trades), a = analyze(ts), e = edge(a), fb = filterBar(() => A.route());
    const body = tab === "overview" ? overview(ts, a, e) : tab === "reports" ? reports(ts, rest[1]) : risk(ts, a);
    main.innerHTML = A.topbar("Analytics", `${a.n} trades · ${a.days} trading days${filt().range !== "all" ? " · filtered" : ""}`) + tabsHTML(tab) + fb.html + body;
    A.wireTopbar(main); fb.wire(main); A.bindTips(main);
    $$("[data-dim]", main).forEach((b) => (b.onclick = () => (location.hash = "#analytics/reports/" + b.dataset.dim)));
    $$("[data-day]", main).forEach((el) => el.addEventListener("click", () => A.openDay(el.dataset.day)));
  };
  const tabsHTML = (on) => `<div class="seg tr-tabs">${[["overview", "Overview"], ["reports", "Reports"], ["risk", "Risk & drawdown"], ["journal", "Journal days"]].map(([k, l]) => `<button class="${on === k ? "on" : ""}" onclick="location.hash='#analytics/${k}'">${l}</button>`).join("")}</div>`;

  function overview(ts, a, e) {
    if (!a.n) return `<div class="card empty mt">No trades match these filters.</div>`;
    const dm = a.dm, last = a.dayList.slice(-30).map((d) => ({ label: fmtDate(d, { month: "short", day: "numeric" }), v: Math.round(dm[d].net), sub: `${dm[d].n} trades` }));
    const dist = (() => { const nets = ts.map((t) => t.net), lo = Math.min(...nets), hi = Math.max(...nets), k = 12, st = (hi - lo) / k || 1; return Array.from({ length: k }, (_, i) => { const a0 = lo + i * st, a1 = a0 + st; return { label: moneyTxt(Math.round(a0 + st / 2), 0), v: nets.filter((x) => x >= a0 && (i === k - 1 ? x <= a1 : x < a1)).length, color: a0 + st / 2 < 0 ? "var(--loss)" : "var(--win)" }; }); })();
    const sides = [1, -1].map((d) => ({ d, s: analyze(ts.filter((t) => t.dir === d)) }));
    const recent = ts.slice().sort((x, y) => y.tIn - x.tIn).slice(0, 8);
    return `<div class="grid g6 mt">
        ${tile("Net P&L", money(a.net, { dec: 0 }), `gross ${moneyTxt(a.gross, 0)} · fees ${moneyTxt(-a.fees, 0)}`, cls(a.net))}${tile("Win rate", pct(a.winRate), `${a.wins}W · ${a.losses}L · ${a.be} BE`)}
        ${tile("Profit factor", fx2(a.pf), "gross profit ÷ gross loss")}${tile("Expectancy", money(a.exp, { dec: 0 }), "average net per trade", cls(a.exp))}
        ${tile("Avg win ÷ avg loss", fx2(a.payoff), `${moneyTxt(a.avgW, 0)} / ${moneyTxt(a.avgL, 0)}`)}${tile("Max drawdown", money(a.mdd, { dec: 0 }), a.mddPct != null ? pct(a.mddPct, 1) + " of account" : "", "loss")}
      </div>
      <div class="grid g3 mt">
        <div class="card span2"><h3>Equity curve <span class="r">net, trade by trade</span></h3>${A.areaChart([{ date: a.curve[0].date, v: 0, p: 0 }].concat(a.curve), { h: 380 })}</div>
        <div class="card glow"><h3>Edge score <span class="r">0–100</span></h3><div class="row" style="gap:18px;align-items:center">${A.ring(e.score / 100, { size: 110, label: String(e.score), sub: "edge", color: e.score >= 70 ? "var(--win)" : e.score >= 45 ? "var(--warn)" : "var(--loss)" })}<p class="mut" style="font-size:12px;margin:0">Our own blend of the numbers below, each scaled 0–100 and averaged. It is not any other platform's score.</p></div>
          ${e.parts.map((p) => `<div class="tr-bar" title="${esc(p[3])}"><span>${esc(p[0])} <b class="num">${esc(p[2])}</b></span><i><b style="width:${p[1].toFixed(0)}%"></b></i></div>`).join("")}</div>
      </div>
      <div class="grid g6 mt">
        ${tile("Green days", pct(a.dayWin), `${a.green} green · ${a.red} red`)}${tile("Best / worst day", `<span style="font-size:.7em"><span class="win">${money(a.bestDay, { dec: 0 })}</span> / <span class="loss">${money(a.worstDay, { dec: 0 })}</span></span>`, `avg ${moneyTxt(a.avgDay, 0)} a day`)}
        ${tile("Largest win / loss", `<span style="font-size:.7em"><span class="win">${money(a.bestT, { dec: 0 })}</span> / <span class="loss">${money(a.worstT, { dec: 0 })}</span></span>`, "single trade")}${tile("Streaks", `<span class="win">${a.bw}W</span> <span class="dim">/</span> <span class="loss">${a.bl}L</span>`, `days: ${a.bgd} green · ${a.brd} red in a row`)}
        ${tile("Trades a day", fx2(a.tpd, 1), `avg hold ${fmtHold(a.avgHold)}`)}${a.rN ? tile("R multiple", `${a.rTotal >= 0 ? "+" : ""}${a.rTotal.toFixed(1)}R`, `avg ${a.rAvg.toFixed(2)}R over ${a.rN} trades`, cls(a.rTotal)) : tile("Fees paid", money(-a.fees, { dec: 0 }), pct(a.gross ? a.fees / Math.abs(a.gross) : 0) + " of gross")}
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Daily P&L <span class="r">last ${last.length} trading days</span></h3>${A.barChart(last, { h: 230 })}</div>
        <div class="card"><h3>Trade P&L distribution</h3>${A.barChart(dist, { h: 230, fmt: (v) => String(v), signed: false })}</div>
        <div class="card"><h3>Long vs short</h3><table class="tbl"><thead><tr><th></th><th class="r">Trades</th><th class="r">Win rate</th><th class="r">Net</th><th class="r">PF</th><th class="r">Expectancy</th></tr></thead><tbody>${sides.map(({ d, s }) => `<tr><td><span class="chip ${d > 0 ? "win" : "loss"}">${d > 0 ? "Long" : "Short"}</span></td><td class="r num">${s.n}</td><td class="r num">${pct(s.winRate)}</td><td class="r num ${cls(s.net)}">${money(s.net, { dec: 0 })}</td><td class="r num">${fx2(s.pf)}</td><td class="r num ${cls(s.exp)}">${money(s.exp, { dec: 0 })}</td></tr>`).join("")}</tbody></table>
          <div class="row" style="justify-content:center;margin-top:14px;gap:22px">${A.donut([{ label: "Win", v: a.wins, color: "var(--win)" }, { label: "Loss", v: a.losses, color: "var(--loss)" }, { label: "Breakeven", v: a.be, color: "var(--be)" }], { label: pct(a.winRate), sub: "win rate", size: 150 })}</div></div>
        <div class="card"><h3>When you make and lose money <span class="r">entry time, ET</span></h3>${heat(ts)}<div class="row" style="margin-top:12px;gap:8px">${["session", "hour", "weekday", "hold", "setup", "mistake"].map((k) => `<button class="btn sm ghost" data-dim="${k}">${esc(DIMS[k][0])} report →</button>`).join("")}</div></div>
        <div class="card spanall"><h3>Recent trades <span class="r"><a href="#trades">All trades →</a></span></h3><table class="tbl"><tbody>${recent.map((t) => `<tr data-trade="${t.id}" style="cursor:pointer"><td>${esc(fmtDate(tday(t.tIn)))}</td><td class="num">${esc(etTime(t.tIn))}</td><td><b>${esc(t.root)}</b> <span class="chip ${t.dir > 0 ? "win" : "loss"}">${t.dir > 0 ? "Long" : "Short"} ${t.qty}</span></td><td>${esc(DB.meta[t.id]?.setup || "")}</td><td class="r num">${fmtHold(hold(t))}</td><td class="r num ${cls(t.net)}">${money(t.net)}</td></tr>`).join("")}</tbody></table></div>
      </div>`;
  }
  function reports(ts, dim) {
    dim = DIMS[dim] ? dim : "symbol";
    const rows = groupBy(ts, dim);
    const tagHint = ["setup", "tag", "mistake"].includes(dim) && !Object.keys(DB.meta).length ? `<p class="mut" style="font-size:13px">Open any trade on the Trades page to add its setup, tags and mistakes; they show up here.</p>` : "";
    return `<div class="seg mt tr-dims">${Object.entries(DIMS).map(([k, v]) => `<button class="${dim === k ? "on" : ""}" data-dim="${k}">${esc(v[0])}</button>`).join("")}</div>
      <div class="grid g2 mt">
        <div class="card"><h3>Net P&L by ${esc(DIMS[dim][0].toLowerCase())}</h3>${A.barChart(rows.slice(0, 24).map((r) => ({ label: r.k.length > 12 ? r.k.slice(0, 11) + "…" : r.k, v: Math.round(r.s.net), sub: `${r.s.n} trades · ${pct(r.s.winRate)} win rate` })), { h: 260 })}</div>
        <div class="card"><h3>Win rate by ${esc(DIMS[dim][0].toLowerCase())}</h3>${A.barChart(rows.slice(0, 24).map((r) => ({ label: r.k.length > 12 ? r.k.slice(0, 11) + "…" : r.k, v: Math.round(r.s.winRate * 100), sub: `${r.s.wins}W · ${r.s.losses}L` })), { h: 260, fmt: (v) => v + "%", signed: false })}</div>
        <div class="card spanall">${tagHint}${groupTable(rows)}</div>
      </div>`;
  }
  function risk(ts, a) {
    if (!a.n) return `<div class="card empty mt">No trades match these filters.</div>`;
    const sorted = ts.slice().sort((x, y) => x.tOut - y.tOut), W = 20;
    const roll = (fn) => sorted.length < W ? [] : sorted.slice(W - 1).map((_, i) => { const w = sorted.slice(i, i + W); return { v: fn(analyze(w)), label: `Trades ${i + 1}–${i + W}` }; });
    const ex = ts.filter((t) => t.mae != null && t.mfe != null);
    return `<div class="grid g6 mt">
        ${tile("Max drawdown", money(a.mdd, { dec: 0 }), a.mddPct != null ? pct(a.mddPct, 1) + " of account size + peak" : "", "loss")}${tile("Time under water", pct(a.timeUnder), `longest drawdown ${a.longestDD} day${a.longestDD === 1 ? "" : "s"}`)}
        ${tile("Recovery factor", fx2(a.recovery), "net ÷ max drawdown")}${tile("Sharpe (daily)", fx2(a.sharpe), "avg day ÷ std dev × √252", "", "Annualised from daily P&L in dollars")}
        ${tile("Sortino (daily)", fx2(a.sortino), "counts only losing-day swings")}${tile("SQN", fx2(a.sqn), "√trades (max 100) × avg ÷ std dev")}
      </div>
      <div class="grid g6 mt">
        ${tile("Daily std dev", "$" + Math.round(a.sdDay).toLocaleString("en-US"), "how much a day swings")}${tile("Kelly fraction", a.kelly == null ? "—" : pct(a.kelly, 1), "win rate − loss rate ÷ payoff")}
        ${tile("Max losing streak", a.bl + (a.bl === 1 ? " trade" : " trades"), a.brd + " red days in a row", "loss")}${tile("Max winning streak", a.bw + (a.bw === 1 ? " trade" : " trades"), a.bgd + " green days in a row", "win")}
        ${tile("Hold: wins vs losses", `<span style="font-size:.7em"><span class="win">${fmtHold(a.holdW)}</span> / <span class="loss">${fmtHold(a.holdL)}</span></span>`, a.holdL > a.holdW * 1.5 ? "losers held much longer than winners" : "")}${tile("Gross vs net", `<span style="font-size:.7em">${money(a.gross, { dec: 0 })} → ${money(a.net, { dec: 0 })}</span>`, `fees ${moneyTxt(-a.fees, 0)}`)}
      </div>
      <div class="grid g2 mt">
        <div class="card"><h3>Drawdown <span class="r">from the last equity high</span></h3>${A.areaChart(a.ddc, { h: 240, color: "var(--loss)" })}</div>
        <div class="card"><h3>Rolling win rate <span class="r">last ${W} trades</span></h3>${lineChart(roll((s) => s.winRate * 100), { fmt: (v) => Math.round(v) + "%", min: 0, max: 100, ref: 50 })}</div>
        <div class="card"><h3>Rolling expectancy <span class="r">last ${W} trades</span></h3>${lineChart(roll((s) => s.exp), { fmt: (v) => moneyTxt(Math.round(v)), ref: 0, color: "var(--acc2)" })}</div>
        <div class="card"><h3>Rolling profit factor <span class="r">last ${W} trades, capped at 5</span></h3>${lineChart(roll((s) => Math.min(5, isFinite(s.pf) ? s.pf : 5)), { fmt: (v) => v.toFixed(2), min: 0, ref: 1, color: "var(--warn)" })}</div>
        <div class="card spanall"><h3>Trade path: MAE and MFE <span class="r">${ex.length ? ex.length + " trades with excursion data" : "needs an export with MAE / MFE (NinjaTrader)"}</span></h3>
          ${ex.length ? `<div class="grid g3" style="gap:10px;margin-bottom:12px">${tile("Avg MAE", money(a.avgMAE, { dec: 0 }), "worst open P&L before the exit", "loss")}${tile("Avg MFE", money(a.avgMFE, { dec: 0 }), "best open P&L before the exit", "win")}${tile("MFE capture", a.capture == null ? "—" : pct(a.capture), "(gross − MAE) ÷ (MFE − MAE), averaged")}</div>
            <div class="grid g2"><div>${scatter(ex.map((t) => ({ x: t.mfe, y: t.net, tip: `${fmtDate(tday(t.tIn))} ${t.root}<br>MFE ${moneyTxt(t.mfe, 0)} · net ${moneyTxt(t.net, 0)}` })), { xl: "MFE", yl: "Net" })}</div><div>${scatter(ex.map((t) => ({ x: -t.mae, y: t.net, tip: `${fmtDate(tday(t.tIn))} ${t.root}<br>MAE ${moneyTxt(t.mae, 0)} · net ${moneyTxt(t.net, 0)}` })), { xl: "Heat taken (MAE)", yl: "Net" })}</div></div>` : `<p class="mut">Tradovate and TopstepX exports don't include how far each trade went for or against you. NinjaTrader's Trades export does, and these charts fill in automatically when you import it.</p>`}</div>
      </div>`;
  }

  // ------------------------------------------------------------------ nav + boot
  A.ICONS.trades = A.ICONS.journal || A.ICONS.analytics;
  const at = A.NAV.findIndex((n) => n && n[0] === "analytics");
  if (at >= 0 && !A.NAV.some((n) => n && n[0] === "trades")) A.NAV.splice(at + 1, 0, ["trades", "Trades"]);
  A.TRADES = { get db() { return DB; }, readFiles, addTrade, analyze, importRows, parseCSV, finish, pairFills, rootOf, tday, applyDays, reload() { DB = load(); applyDays(); } };
  applyDays();
})();
