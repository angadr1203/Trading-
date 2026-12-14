/* Trading OS — P&L card generator (canvas → PNG) */
(function () {
  "use strict";
  const A = window.App;
  const { $, $$, esc, iso, parseISO, addDays, MONTHS } = A;

  const BACKS = {
    theme: { n: "Theme" },
    midnight: { n: "Midnight", g: ["#0b0f1a", "#111827", "#1e1b4b"] },
    violet: { n: "Violet", g: ["#1e0b3a", "#3b0764", "#0b0414"] },
    emerald: { n: "Emerald", g: ["#03140f", "#064e3b", "#022c22"] },
    gold: { n: "Gold", g: ["#120d03", "#3d2c07", "#0a0702"] },
    crimson: { n: "Crimson", g: ["#140306", "#4c0519", "#0a0203"] },
    ocean: { n: "Ocean", g: ["#020617", "#0c4a6e", "#082f49"] },
    sunset: { n: "Sunset", g: ["#1e1b4b", "#9d174d", "#f97316"] },
    mono: { n: "Mono", g: ["#050505", "#161616", "#0a0a0a"] },
    paper: { n: "Paper", g: ["#f8f5ef", "#efe9dd", "#e7dfcf"], light: true },
    image: { n: "Your image" },
  };
  const ASPECT = { "1:1": [1080, 1080], "4:5": [1080, 1350], "16:9": [1600, 900], "9:16": [1080, 1920] };
  const DEF = { period: "month", from: "", to: "", show: "usd", layout: "classic", back: "theme", image: "", dim: 0.45, aspect: "4:5", accent: "", handle: "", title: "", fields: { winrate: true, pf: true, days: true, best: true, avg: true, curve: true, pct: false, date: true, brand: true, streak: false }, glow: true, round: true };
  let C = Object.assign({}, DEF, A.store.get("card", {})); C.fields = Object.assign({}, DEF.fields, C.fields || {});
  const save = () => A.store.set("card", C);

  function range() {
    const last = A.J.filter((e) => e.traded).at(-1);
    const ref = last ? last.d : new Date();
    const y = ref.getFullYear(), m = ref.getMonth();
    const mon = addDays(ref, -((ref.getDay() + 6) % 7));
    switch (C.period) {
      case "day": return [iso(ref), iso(ref), ref.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })];
      case "week": return [iso(mon), iso(addDays(mon, 6)), `Week of ${mon.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`];
      case "month": return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0)), `${MONTHS[m]} ${y}`];
      case "year": return [`${y}-01-01`, `${y}-12-31`, `${y}`];
      case "custom": return [C.from || "2000-01-01", C.to || iso(new Date()), `${C.from ? parseISO(C.from).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Start"} – ${C.to ? parseISO(C.to).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Today"}`];
      default: return ["2000-01-01", "2999-12-31", "All time"];
    }
  }

  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  const fontOf = (v, fb) => (css(v) || fb);
  let IMG = null, IMGSRC = "";
  function loadImg(src) { return new Promise((res) => { if (!src) return res(null); if (src === IMGSRC && IMG) return res(IMG); const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => { IMG = i; IMGSRC = src; res(i); }; i.onerror = () => res(null); i.src = src; }); }

  function fmt$(n, dec) { const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: dec ?? (Math.abs(n) < 1000 && n % 1 ? 2 : 0), maximumFractionDigits: dec ?? 2 }); return (n < 0 ? "-" : n > 0 ? "+" : "") + "$" + s; }

  async function draw(cv) {
    const [W, H] = ASPECT[C.aspect]; cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    const [from, to, label] = range();
    const list = A.J.filter((e) => e.date >= from && e.date <= to);
    const s = A.stats(list);
    const t = A.THEMES[A.S.theme] || {};
    const back = BACKS[C.back] || BACKS.theme;
    const light = C.back === "theme" ? !!t.light : !!back.light;
    const ink = light ? "#111318" : "#f5f3fa", mut = light ? "rgba(17,19,24,.55)" : "rgba(245,243,250,.6)";
    const acc = C.accent || css("--acc") || "#8b5cf6", acc2 = css("--acc2") || acc;
    const win = light ? "#059669" : "#3ddc97", loss = light ? "#dc2626" : "#ff5a6e";
    const fD = fontOf("--font-display", "Inter").replace(/;$/, ""), fN = fontOf("--font-num", "monospace"), fB = fontOf("--font-body", "Inter");
    const u = W / 1080;

    // background
    const stops = C.back === "theme" ? [t.bg2 || "#14101f", t.bg || "#0b0910", t.bg || "#0b0910"] : back.g || ["#0b0f1a", "#111827", "#1e1b4b"];
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, stops[0]); g.addColorStop(0.55, stops[1]); g.addColorStop(1, stops[2]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    if (C.back === "image") {
      const img = await loadImg(C.image);
      if (img) { const r = Math.max(W / img.width, H / img.height); const iw = img.width * r, ih = img.height * r; x.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih); x.fillStyle = `rgba(0,0,0,${C.dim})`; x.fillRect(0, 0, W, H); }
    }
    if (C.glow) {
      const rg = x.createRadialGradient(W * 0.85, H * 0.1, 0, W * 0.85, H * 0.1, W * 0.8); rg.addColorStop(0, hexA(acc, 0.45)); rg.addColorStop(1, hexA(acc, 0)); x.fillStyle = rg; x.fillRect(0, 0, W, H);
      const rg2 = x.createRadialGradient(W * 0.05, H, 0, W * 0.05, H, W * 0.7); rg2.addColorStop(0, hexA(acc2, 0.22)); rg2.addColorStop(1, hexA(acc2, 0)); x.fillStyle = rg2; x.fillRect(0, 0, W, H);
    }
    // grain
    x.globalAlpha = light ? 0.03 : 0.05; for (let i = 0; i < 2500; i++) { x.fillStyle = Math.random() > 0.5 ? "#fff" : "#000"; x.fillRect(Math.random() * W, Math.random() * H, 1.5 * u, 1.5 * u); } x.globalAlpha = 1;

    const P = 80 * u;
    const value = C.show === "r" ? s.totalR : C.show === "pct" ? (A.S.startBalance ? (s.net / A.S.startBalance) * 100 : 0) : s.net;
    const valTxt = C.show === "r" ? `${value >= 0 ? "+" : ""}${value.toFixed(1)}R` : C.show === "pct" ? `${value >= 0 ? "+" : ""}${value.toFixed(2)}%` : fmt$(value, Math.abs(value) >= 1000 ? 0 : undefined);
    const valCol = value > 0 ? win : value < 0 ? loss : ink;

    // header
    x.textBaseline = "alphabetic";
    if (C.fields.brand) {
      roundRect(x, P, P, 64 * u, 64 * u, 18 * u); const lg = x.createLinearGradient(P, P, P + 64 * u, P + 64 * u); lg.addColorStop(0, acc); lg.addColorStop(1, acc2); x.fillStyle = lg; x.fill();
      x.fillStyle = "#fff"; x.font = `700 ${28 * u}px ${fD}`; x.textAlign = "center"; x.fillText((A.S.name || "T").trim()[0].toUpperCase(), P + 32 * u, P + 43 * u); x.textAlign = "left";
      x.fillStyle = ink; x.font = `600 ${30 * u}px ${fD}`; x.fillText(C.title || (A.S.name ? A.S.name : "Trading Journal"), P + 84 * u, P + 30 * u);
      x.fillStyle = mut; x.font = `500 ${22 * u}px ${fB}`; x.fillText(C.handle || "NQ · LIT x AMD", P + 84 * u, P + 60 * u);
    }
    if (C.fields.date) { x.textAlign = "right"; x.fillStyle = mut; x.font = `600 ${22 * u}px ${fB}`; x.fillText(label.toUpperCase(), W - P, P + 30 * u); x.textAlign = "left"; }

    if (C.layout === "calendar") return drawCalendar(x, { W, H, P, u, s, list, from, to, ink, mut, win, loss, acc, fD, fN, fB, valTxt, valCol, label, light });

    // main number
    const midY = C.layout === "minimal" ? H * 0.52 : H * (C.aspect === "16:9" ? 0.5 : 0.4);
    x.fillStyle = mut; x.font = `600 ${24 * u}px ${fB}`; x.textAlign = C.layout === "minimal" ? "center" : "left";
    const ax = C.layout === "minimal" ? W / 2 : P;
    x.fillText(C.show === "r" ? "NET R" : C.show === "pct" ? "RETURN" : "NET P&L", ax, midY - 150 * u);
    let size = 190 * u; x.font = `700 ${size}px ${fN}`; while (x.measureText(valTxt).width > W - P * 2 && size > 60) { size -= 6; x.font = `700 ${size}px ${fN}`; }
    x.save(); x.shadowColor = hexA(valCol, 0.55); x.shadowBlur = 60 * u; x.fillStyle = valCol; x.fillText(valTxt, ax, midY); x.restore();
    if (C.show === "usd" && C.fields.pct && A.S.startBalance) { x.fillStyle = valCol; x.font = `600 ${34 * u}px ${fN}`; x.fillText(`${s.net >= 0 ? "+" : ""}${((s.net / A.S.startBalance) * 100).toFixed(2)}%`, ax, midY + 56 * u); }
    x.textAlign = "left";

    // curve
    const pts = s.curve.map((c) => c.v);
    if (C.fields.curve && pts.length > 1 && C.layout !== "minimal") {
      const cy = midY + (C.fields.pct ? 90 : 50) * u, ch = (C.aspect === "16:9" ? 150 : C.aspect === "1:1" ? 170 : 240) * u, cw = W - P * 2;
      const all = [0, ...pts], mn = Math.min(...all), mx = Math.max(...all), rg = mx - mn || 1;
      const X = (i) => P + (i / (all.length - 1)) * cw, Y = (v) => cy + ch - ((v - mn) / rg) * ch;
      x.beginPath(); all.forEach((v, i) => (i ? x.lineTo(X(i), Y(v)) : x.moveTo(X(i), Y(v))));
      const lineCol = value >= 0 ? win : loss;
      x.save(); x.strokeStyle = lineCol; x.lineWidth = 5 * u; x.lineJoin = "round"; x.shadowColor = hexA(lineCol, 0.6); x.shadowBlur = 24 * u; x.stroke(); x.restore();
      x.lineTo(X(all.length - 1), cy + ch); x.lineTo(X(0), cy + ch); x.closePath();
      const fg = x.createLinearGradient(0, cy, 0, cy + ch); fg.addColorStop(0, hexA(lineCol, 0.32)); fg.addColorStop(1, hexA(lineCol, 0)); x.fillStyle = fg; x.fill();
      x.setLineDash([6 * u, 8 * u]); x.strokeStyle = light ? "rgba(0,0,0,.15)" : "rgba(255,255,255,.18)"; x.lineWidth = 2 * u; x.beginPath(); x.moveTo(P, Y(0)); x.lineTo(W - P, Y(0)); x.stroke(); x.setLineDash([]);
    }

    // stat tiles
    const tiles = [];
    if (C.fields.winrate) tiles.push(["Win rate", A.pct(s.winRate), ink]);
    if (C.fields.pf) tiles.push(["Profit factor", isFinite(s.pf) ? s.pf.toFixed(2) : "∞", ink]);
    if (C.fields.days) tiles.push(["Days", `${s.wins}W ${s.losses}L`, ink]);
    if (C.fields.best) tiles.push(["Best day", fmt$(s.best, 0), win]);
    if (C.fields.avg) tiles.push(["Avg win", fmt$(s.avgW, 0), win]);
    if (C.fields.streak) tiles.push(["Best streak", `${s.bestW}W`, ink]);
    if (tiles.length) {
      const cols = Math.min(tiles.length, C.aspect === "16:9" ? 6 : 3), rows = Math.ceil(tiles.length / cols);
      const gap = 18 * u, th = 128 * u, tw = (W - P * 2 - gap * (cols - 1)) / cols;
      let ty = H - P - rows * th - (rows - 1) * gap - (C.fields.brand ? 34 * u : 0);
      tiles.forEach(([l, v, c], i) => {
        const cx = P + (i % cols) * (tw + gap), cyy = ty + Math.floor(i / cols) * (th + gap);
        roundRect(x, cx, cyy, tw, th, 22 * u); x.fillStyle = light ? "rgba(255,255,255,.55)" : "rgba(255,255,255,.06)"; x.fill(); x.strokeStyle = light ? "rgba(0,0,0,.06)" : "rgba(255,255,255,.1)"; x.lineWidth = 1.5 * u; x.stroke();
        x.fillStyle = mut; x.font = `600 ${19 * u}px ${fB}`; x.fillText(l.toUpperCase(), cx + 24 * u, cyy + 44 * u);
        x.fillStyle = c; let fs = 40 * u; x.font = `700 ${fs}px ${fN}`; while (x.measureText(v).width > tw - 48 * u && fs > 16) { fs -= 2; x.font = `700 ${fs}px ${fN}`; } x.fillText(v, cx + 24 * u, cyy + 98 * u);
      });
    }
    footer(x, { W, H, P, u, mut, fB });
  }

  function drawCalendar(x, o) {
    const { W, H, P, u, list, from, to, ink, mut, win, loss, fN, fB, valTxt, valCol, light } = o;
    x.fillStyle = mut; x.font = `600 ${24 * u}px ${fB}`; x.fillText("NET P&L", P, P + 170 * u);
    x.save(); x.font = `700 ${110 * u}px ${fN}`; x.fillStyle = valCol; x.shadowColor = hexA(valCol, 0.5); x.shadowBlur = 40 * u; x.fillText(valTxt, P, P + 290 * u); x.restore();
    const map = {}; list.forEach((e) => { if (!map[e.date]) map[e.date] = e; });
    const f = parseISO(from); let start = addDays(f, -((f.getDay() + 6) % 7));
    const end = C.period === "month" || C.period === "week" ? parseISO(to) : addDays(start, 34);
    const weeks = Math.max(1, Math.ceil((end - start) / 864e5 / 7 + 0.01));
    const gy = P + 350 * u, gh = H - gy - P - 50 * u, gap = 12 * u, cw = (W - P * 2 - gap * 4) / 5, rh = Math.min(150 * u, (gh - gap * (weeks)) / (weeks + 0.4));
    ["MON", "TUE", "WED", "THU", "FRI"].forEach((d, i) => { x.fillStyle = mut; x.font = `600 ${18 * u}px ${fB}`; x.fillText(d, P + i * (cw + gap) + 6 * u, gy); });
    const maxAbs = Math.max(1, ...list.map((e) => Math.abs(e.pnl || 0)));
    for (let w = 0; w < weeks; w++) for (let i = 0; i < 5; i++) {
      const d = addDays(start, w * 7 + i), k = iso(d), e = map[k];
      const cx = P + i * (cw + gap), cy = gy + 18 * u + w * (rh + gap);
      roundRect(x, cx, cy, cw, rh, 16 * u);
      const c = e?.pnl > 0 ? win : e?.pnl < 0 ? loss : null;
      x.fillStyle = c ? hexA(c, 0.12 + 0.4 * Math.min(1, Math.abs(e.pnl) / maxAbs)) : light ? "rgba(0,0,0,.04)" : "rgba(255,255,255,.04)"; x.fill();
      if (c) { x.strokeStyle = hexA(c, 0.6); x.lineWidth = 1.5 * u; x.stroke(); }
      const out = k < from || k > to;
      x.fillStyle = out ? (light ? "rgba(0,0,0,.25)" : "rgba(255,255,255,.25)") : mut; x.font = `600 ${18 * u}px ${fB}`; x.fillText(String(d.getDate()), cx + 14 * u, cy + 30 * u);
      if (e && e.pnl != null && !out) { x.fillStyle = c || ink; let fs = 26 * u; x.font = `700 ${fs}px ${fN}`; const tx = fmt$(e.pnl, 0); while (x.measureText(tx).width > cw - 24 * u && fs > 12) { fs -= 2; x.font = `700 ${fs}px ${fN}`; } x.fillText(tx, cx + 14 * u, cy + rh - 20 * u); }
    }
    footer(x, o);
  }
  function footer(x, { W, H, P, u, mut, fB }) {
    if (!C.fields.brand) return;
    x.fillStyle = mut; x.font = `500 ${18 * u}px ${fB}`; x.textAlign = "right"; x.fillText("Trade the plan, not the P&L.", W - P, H - P * 0.55); x.textAlign = "left";
  }
  function roundRect(x, X, Y, w, h, r) { r = C.round ? r : 2; x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  function hexA(c, a) {
    c = (c || "#888").trim();
    if (c.startsWith("#")) { let h = c.slice(1); if (h.length === 3) h = h.split("").map((z) => z + z).join(""); const n = parseInt(h.slice(0, 6), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }
    const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(",").map((z) => z.trim()); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; }
    return c;
  }

  A.VIEWS.card = (main) => {
    const fieldLabels = { winrate: "Win rate", pf: "Profit factor", days: "W / L days", best: "Best day", avg: "Avg win", streak: "Best streak", curve: "Equity curve", pct: "% of account", date: "Period label", brand: "Name & footer" };
    main.innerHTML = A.topbar("P&L Card", "Shareable P&L cards from your journal. Every element is customizable.") +
      `<div class="cardgen"><div class="card" style="padding:18px"><canvas id="cv"></canvas></div>
      <div class="card"><div class="field"><span>Period</span><div class="seg" id="per">${["day", "week", "month", "year", "all", "custom"].map((p) => `<button data-v="${p}" class="${C.period === p ? "on" : ""}">${p[0].toUpperCase() + p.slice(1)}</button>`).join("")}</div></div>
        <div class="row" id="cust" style="display:${C.period === "custom" ? "flex" : "none"};margin-bottom:12px"><input type="date" id="from" value="${esc(C.from)}"><input type="date" id="to" value="${esc(C.to)}"></div>
        <div class="field"><span>Show</span><div class="seg" id="show">${[["usd", "$"], ["r", "R"], ["pct", "%"]].map(([k, l]) => `<button data-v="${k}" class="${C.show === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><span>Layout</span><div class="seg" id="lay">${[["classic", "Classic"], ["minimal", "Minimal"], ["calendar", "Calendar"]].map(([k, l]) => `<button data-v="${k}" class="${C.layout === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
        <div class="field"><span>Size</span><div class="seg" id="asp">${Object.keys(ASPECT).map((k) => `<button data-v="${k}" class="${C.aspect === k ? "on" : ""}">${k}</button>`).join("")}</div></div>
        <div class="field"><span>Background</span><div class="swatches">${Object.entries(BACKS).map(([k, b]) => `<button class="swatch ${C.back === k ? "on" : ""}" data-back="${k}" title="${esc(b.n)}" style="background:${b.g ? `linear-gradient(135deg,${b.g.join(",")})` : k === "theme" ? "linear-gradient(135deg,var(--bg2),var(--acc))" : "repeating-linear-gradient(45deg,var(--surface2) 0 6px,transparent 6px 12px)"}"></button>`).join("")}</div></div>
        <div id="imgOpts" style="display:${C.back === "image" ? "block" : "none"}"><div class="field"><span>Image</span><input type="file" id="img" accept="image/*"></div><div class="field"><span>Dim · ${Math.round(C.dim * 100)}%</span><input type="range" id="dim" min="0" max="90" value="${Math.round(C.dim * 100)}"></div></div>
        <div class="field"><span>Accent</span><div class="row"><input type="color" id="acc" value="${esc(C.accent || getComputedStyle(document.documentElement).getPropertyValue("--acc").trim() || "#8b5cf6")}"><button class="btn sm ghost" id="accR">Theme</button><label class="switch" style="flex:1">Glow<input type="checkbox" id="glow" ${C.glow ? "checked" : ""}></label></div></div>
        <div class="field"><span>Title</span><input type="text" id="title" placeholder="${esc(A.S.name || "Trading Journal")}" value="${esc(C.title)}"></div>
        <div class="field"><span>Subtitle / handle</span><input type="text" id="handle" placeholder="NQ · LIT x AMD" value="${esc(C.handle)}"></div>
        <div class="field"><span>Show</span><div class="chips">${Object.entries(fieldLabels).map(([k, l]) => `<label class="chip" style="cursor:pointer"><input type="checkbox" data-f="${k}" ${C.fields[k] ? "checked" : ""}>${l}</label>`).join("")}</div></div>
        <label class="switch">Rounded corners<input type="checkbox" id="round" ${C.round ? "checked" : ""}></label>
        <div class="row" style="margin-top:16px"><button class="btn primary" id="dl">${A.ICONS.download}Download PNG</button><button class="btn" id="cp">Copy</button><button class="btn ghost" id="rs">Reset</button></div></div></div>`;
    A.wireTopbar(main);
    const cv = $("#cv", main);
    const redraw = () => { save(); draw(cv); };
    const segs = { per: "period", show: "show", lay: "layout", asp: "aspect" };
    Object.entries(segs).forEach(([id, k]) => $$(`#${id} button`, main).forEach((b) => (b.onclick = () => { C[k] = b.dataset.v; $$(`#${id} button`, main).forEach((z) => z.classList.toggle("on", z === b)); $("#cust", main).style.display = C.period === "custom" ? "flex" : "none"; redraw(); })));
    $("#from", main).onchange = (e) => { C.from = e.target.value; redraw(); }; $("#to", main).onchange = (e) => { C.to = e.target.value; redraw(); };
    $$("[data-back]", main).forEach((b) => (b.onclick = () => { C.back = b.dataset.back; $$("[data-back]", main).forEach((z) => z.classList.toggle("on", z === b)); $("#imgOpts", main).style.display = C.back === "image" ? "block" : "none"; redraw(); }));
    $("#img", main).onchange = (e) => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { C.image = r.result; try { save(); } catch { A.toast("Image kept for this session only (too large to save)"); } draw(cv); }; r.readAsDataURL(f); };
    $("#dim", main).oninput = (e) => { C.dim = e.target.value / 100; e.target.previousElementSibling.textContent = `Dim · ${e.target.value}%`; redraw(); };
    $("#acc", main).oninput = (e) => { C.accent = e.target.value; redraw(); }; $("#accR", main).onclick = () => { C.accent = ""; redraw(); };
    $("#glow", main).onchange = (e) => { C.glow = e.target.checked; redraw(); }; $("#round", main).onchange = (e) => { C.round = e.target.checked; redraw(); };
    $("#title", main).oninput = (e) => { C.title = e.target.value; redraw(); }; $("#handle", main).oninput = (e) => { C.handle = e.target.value; redraw(); };
    $$("[data-f]", main).forEach((c) => (c.onchange = () => { C.fields[c.dataset.f] = c.checked; redraw(); }));
    $("#dl", main).onclick = () => { const a = document.createElement("a"); a.download = `pnl-${C.period}-${iso(new Date())}.png`; a.href = cv.toDataURL("image/png"); a.click(); };
    $("#cp", main).onclick = () => cv.toBlob(async (b) => { try { await navigator.clipboard.write([new ClipboardItem({ "image/png": b })]); A.toast("Copied to clipboard"); } catch { A.toast("Clipboard blocked — use Download"); } });
    $("#rs", main).onclick = () => { C = JSON.parse(JSON.stringify(DEF)); save(); A.route(); };
    (document.fonts?.ready || Promise.resolve()).then(() => draw(cv));
  };
})();
