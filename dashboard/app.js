/* ar15.nq — core: settings, themes, data model, stats, charts, Notion renderer, router. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // ------------------------------------------------------------------ icons
  const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const ICONS = {
    home: I('<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>'),
    calendar: I('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>'),
    review: I('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
    journal: I('<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    analytics: I('<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>'),
    playbook: I('<path d="M9 5h11M9 12h11M9 19h11"/><path d="M4 5l1 1 2-2M4 12l1 1 2-2M4 19l1 1 2-2"/>'),
    lit: I('<path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/><path d="M9 21h6"/>'),
    mindset: I('<path d="M12 21s-7-4.4-9.3-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.3 6C19 16.6 12 21 12 21z"/>'),
    news: I('<path d="M4 4h13v16H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2"/><path d="M8 8h5M8 12h5M8 16h3"/>'),
    card: I('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 15l3-3 2 2 5-5"/>'),
    settings: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    sync: I('<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>'),
    ext: I('<path d="M14 3h7v7"/><path d="M10 14L21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>'),
    x: I('<path d="M18 6L6 18M6 6l12 12"/>'),
    eye: I('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
    left: I('<path d="M15 18l-6-6 6-6"/>'), right: I('<path d="M9 18l6-6-6-6"/>'),
    download: I('<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>'),
    plus: I('<path d="M12 5v14M5 12h14"/>'),
    cycles: I('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'),
    learn: I('<path d="M3 5.5C6 4 9 4 12 6c3-2 6-2 9-.5V19c-3-1.5-6-1.5-9 .5-3-2-6-2-9-.5zM12 6v13.5"/>'),
    sim: I('<path d="M3 20c3 0 5-14 9-14s6 14 9 14"/><path d="M12 6v14"/>'),
    more: I('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),
    search: I('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
    stage: I('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><circle cx="12" cy="12" r="3"/>'),
    arrange: I('<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>'),
    studio: I('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    grip: I('<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>'),
    flame: I('<path d="M12 2s5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 11 11c0-4 1-9 1-9z"/>'),
  };

  // ------------------------------------------------------------------ themes
  const THEMES = {
    obsidian: { name: "Obsidian Violet", desc: "Deep violet night", bg: "#0b0910", bg2: "#14101f", acc: "#8b5cf6", acc2: "#c4b5fd", glow3: "#ec4899", ink: "#efeaf8", mut: "#a39cb8", dim: "#6f6888", grad: "radial-gradient(ellipse at 10% 0%, #241640 0%, #0b0910 55%)", font: "grotesk" },
    gold: { name: "Midnight Gold", desc: "Black tie, gold leaf", bg: "#0a0a0b", bg2: "#131312", acc: "#d4a94e", acc2: "#f3dea4", glow3: "#7a5c1e", ink: "#f4efe4", mut: "#aaa192", dim: "#6c665b", grad: "radial-gradient(ellipse at 80% -10%, #2a2212 0%, #0a0a0b 55%)", font: "serif", accInk: "#1a1406" },
    aurora: { name: "Aurora", desc: "Northern lights over Calgary", bg: "#06121a", bg2: "#0b1c26", acc: "#2dd4bf", acc2: "#a7f3d0", glow3: "#6366f1", ink: "#e8fbf7", mut: "#93b7b4", dim: "#5d7f80", grad: "linear-gradient(160deg, #04131d 0%, #072227 45%, #0b0f24 100%)", font: "grotesk", accInk: "#032320" },
    tokyo: { name: "Tokyo Night", desc: "Neon rain, indigo streets", bg: "#0b0b1a", bg2: "#12122a", acc: "#ff3ea5", acc2: "#5ce1ff", glow3: "#7c3aed", ink: "#f2f0ff", mut: "#a3a1c8", dim: "#6b6996", grad: "radial-gradient(ellipse at 0% 100%, #2a0f3a 0%, #0b0b1a 55%), #0b0b1a", font: "display" },
    sakura: { name: "Sakura Dusk", desc: "Plum sky, petal pink", bg: "#140b12", bg2: "#1f121c", acc: "#f472b6", acc2: "#fbcfe8", glow3: "#a855f7", ink: "#fdf0f7", mut: "#c3a6b8", dim: "#86687c", grad: "radial-gradient(ellipse at 50% -20%, #3d1730 0%, #140b12 60%)", font: "serif" },
    emerald: { name: "Emerald Vault", desc: "Money green, old banks", bg: "#06110c", bg2: "#0b1b13", acc: "#10b981", acc2: "#86efac", glow3: "#ca8a04", ink: "#ecfdf3", mut: "#93b9a4", dim: "#5b7d6a", grad: "radial-gradient(ellipse at 20% 0%, #0d3322 0%, #06110c 60%)", font: "serif", accInk: "#022c1c" },
    ronin: { name: "Crimson Ronin", desc: "Discipline. Blade. Ink.", bg: "#0c0707", bg2: "#170d0d", acc: "#e11d48", acc2: "#fda4af", glow3: "#f97316", ink: "#fbefef", mut: "#b9a0a0", dim: "#7d6262", grad: "radial-gradient(ellipse at 100% 0%, #3a0d14 0%, #0c0707 55%)", font: "display" },
    sunset: { name: "Sunset Mirage", desc: "Desert heat, magenta haze", bg: "#120a10", bg2: "#1d1018", acc: "#fb7185", acc2: "#fdba74", glow3: "#c026d3", ink: "#fff3ee", mut: "#c7a9a4", dim: "#89706d", grad: "linear-gradient(170deg, #2b0f24 0%, #120a10 45%, #1a0d08 100%)", font: "grotesk" },
    ocean: { name: "Ocean Abyss", desc: "Cold, deep, calm", bg: "#050c16", bg2: "#0a1626", acc: "#3b82f6", acc2: "#93c5fd", glow3: "#06b6d4", ink: "#eaf2ff", mut: "#93a8c6", dim: "#5d7090", grad: "radial-gradient(ellipse at 50% 120%, #0b2a52 0%, #050c16 60%)", font: "grotesk" },
    noir: { name: "Mono Noir", desc: "Nothing but the numbers", bg: "#080808", bg2: "#111111", acc: "#f5f5f5", acc2: "#a3a3a3", glow3: "#525252", ink: "#f5f5f5", mut: "#a3a3a3", dim: "#666", grad: "#080808", font: "mono", accInk: "#0a0a0a" },
    glass: { name: "Arctic Glass", desc: "Light, frosted, clean", light: true, bg: "#e9eef6", bg2: "#f6f8fc", acc: "#4f46e5", acc2: "#0ea5e9", glow3: "#a5b4fc", ink: "#0f172a", mut: "#526079", dim: "#8a96ab", grad: "linear-gradient(135deg, #dfe7f5 0%, #eef2fb 50%, #e4ecf7 100%)", font: "grotesk" },
    ivory: { name: "Ivory Ledger", desc: "Paper journal, fountain ink", light: true, bg: "#f3eee4", bg2: "#fbf8f2", acc: "#7c2d12", acc2: "#b45309", glow3: "#d6c7a8", ink: "#1f1a14", mut: "#6b5f50", dim: "#9b8f7e", grad: "#f3eee4", font: "serif" },
  };
  const FONTS = {
    grotesk: { label: "Space Grotesk / Inter", display: '"Space Grotesk", "Inter", sans-serif', body: '"Inter", system-ui, sans-serif', css: "family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700" },
    serif: { label: "Fraunces / Inter", display: '"Fraunces", Georgia, serif', body: '"Inter", system-ui, sans-serif', css: "family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700" },
    display: { label: "Syne / Manrope", display: '"Syne", "Manrope", sans-serif', body: '"Manrope", system-ui, sans-serif', css: "family=Syne:wght@600;700;800&family=Manrope:wght@400;500;600;700" },
    mono: { label: "JetBrains Mono / IBM Plex", display: '"JetBrains Mono", monospace', body: '"IBM Plex Sans", system-ui, sans-serif', css: "family=IBM+Plex+Sans:wght@400;500;600;700" },
    editorial: { label: "Playfair / Lato", display: '"Playfair Display", Georgia, serif', body: '"Lato", system-ui, sans-serif', css: "family=Playfair+Display:wght@600;700;800&family=Lato:wght@400;700" },
    clean: { label: "Outfit / Outfit", display: '"Outfit", sans-serif', body: '"Outfit", system-ui, sans-serif', css: "family=Outfit:wght@400;500;600;700" },
  };

  // ------------------------------------------------------------------ settings
  const DEFAULTS = {
    theme: "obsidian", font: "", accent: "", accent2: "", bgStyle: "live", bgImage: "", bgDim: 0.55, radius: 18, blur: 18,
    glass: true, motion: true, compactNav: false, privacy: false, weekends: false,
    name: "", beThreshold: 50, startBalance: 25000, localTz: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Edmonton",
    fHead: "", fBody: "", fNum: "", fx: {}, surf: "glass", space: "normal", panel: 84, glow: 45, scale: 100, custom: null,
    widgets: [], hidden: [], wsize: {}, myLooks: [],
    showTimeline: true, extraQuotes: [], currencies: ["USD"], impacts: ["High", "Medium"],
    lines: 50, bw: 1, shadowK: 50, hWeight: 700, hTrack: 0, width: "normal", lookDaily: false, lookDay: "",
  };
  const LS = "tradingos.v1";
  let S = Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(LS) || "{}"));
  const save = () => localStorage.setItem(LS, JSON.stringify(S));
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem("tos." + k)) ?? d; } catch { return d; } },
    set: (k, v) => localStorage.setItem("tos." + k, JSON.stringify(v)),
  };

  function themeKey() {
    if (!S.themeDaily || S.studioV) return S.theme;
    const pool = (S.themePool && S.themePool.length ? S.themePool : Object.keys(THEMES)).filter((k) => THEMES[k]);
    const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
    return pool[(day * 7919) % pool.length] || S.theme;
  }
  // black or white text on the accent, whichever reads better (white wins ties so purple keeps white)
  const inkOn = (hex) => { const v = (hex || "").match(/^#([0-9a-f]{6})$/i); if (!v) return "#fff"; const l = [0, 2, 4].map((i) => { const c = parseInt(v[1].slice(i, i + 2), 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), L = .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; return 1.05 / (L + .05) >= 3.4 ? "#ffffff" : "#0b0a10"; };
  // the active theme, with a palette made in the Studio laid over it
  const theme = () => Object.assign({}, THEMES[themeKey()] || THEMES.obsidian, S.custom || {});
  const hooks = { theme: [], route: [] };
  function applyTheme() {
    const t = theme();
    const r = document.documentElement.style;
    const acc = S.accent || t.acc, acc2 = S.accent2 || t.acc2;
    const light = !!t.light;
    const set = (k, v) => r.setProperty(k, v);
    set("--bg", t.bg); set("--bg2", t.bg2); set("--acc", acc); set("--acc2", acc2); set("--glow3", t.glow3);
    set("--ink", t.ink); set("--mut", t.mut); set("--dim", t.dim); set("--acc-ink", inkOn(S.accent || t.acc));
    set("--surface", light ? "rgba(255,255,255,.62)" : `color-mix(in srgb, ${t.bg2} 72%, transparent)`);
    set("--surface2", light ? "rgba(255,255,255,.8)" : `color-mix(in srgb, ${t.bg2} 60%, #ffffff 4%)`);
    const lk = (S.lines ?? 50) / 50; // Studio: line strength, 50 = default
    set("--line", light ? `rgba(15,23,42,${(.08 * lk).toFixed(3)})` : `rgba(255,255,255,${(.07 * lk).toFixed(3)})`);
    set("--line2", light ? `rgba(15,23,42,${(.14 * lk).toFixed(3)})` : `rgba(255,255,255,${(.13 * lk).toFixed(3)})`);
    if (t.line) { set("--line", `color-mix(in srgb, ${t.line} ${Math.round(28 * lk)}%, transparent)`); set("--line2", `color-mix(in srgb, ${t.line} ${Math.round(48 * lk)}%, transparent)`); }
    set("--hw", S.hWeight || 700); set("--ht", (S.hTrack ?? 0) / 100 + "em"); set("--bw", (S.bw ?? 1) + "px");
    set("--page-w", { narrow: "1180px", wide: "1900px", full: "100%" }[S.width] || "1560px");
    set("--win", t.win || (light ? "#059669" : "#3ddc97")); set("--loss", t.loss || (light ? "#dc2626" : "#ff5a6e"));
    set("--be", t.be || "#a7a3b6"); set("--warn", t.warn || "#ffb547"); set("--info", t.info || "#5cc8ff");
    const sk = (S.shadowK ?? 50) / 50;
    set("--shadow", light ? `0 ${10 * sk}px ${30 * sk}px rgba(15,23,42,${(.08 * sk).toFixed(3)})` : `0 ${10 * sk}px ${40 * sk}px rgba(0,0,0,${Math.min(.8, .35 * sk).toFixed(3)})`);
    set("--bg-grad", t.grad); set("--radius", S.radius + "px"); set("--radius-sm", Math.max(6, S.radius - 6) + "px");
    set("--blur", (S.glass ? S.blur : 0) + "px"); set("--bg-dim", S.bgDim);
    set("--bg-image", S.bgStyle === "image" && S.bgImage ? `url("${S.bgImage.replace(/"/g, "%22")}")` : "none");
    document.documentElement.style.colorScheme = light ? "light" : "dark";
    const f = FONTS[S.font || t.font] || FONTS.grotesk;
    const xf = (k, d) => (App.XFONTS?.[k] ? App.XFONTS[k][0] : d);
    set("--font-display", xf(S.fHead, f.display)); set("--font-body", xf(S.fBody, f.body)); set("--font-num", xf(S.fNum, '"JetBrains Mono", ui-monospace, monospace'));
    const href = `https://fonts.googleapis.com/css2?${f.css}&family=JetBrains+Mono:wght@500;600;700&display=swap`;
    if ($("#fontlink").getAttribute("href") !== href) $("#fontlink").href = href;
    document.body.dataset.bgstyle = S.bgStyle;
    document.body.classList.toggle("flat", !S.glass);
    document.body.classList.toggle("no-motion", !S.motion);
    document.body.classList.toggle("compact-nav", !!S.compactNav);
    document.body.classList.toggle("privacy", !!S.privacy);
    const meta = document.querySelector('meta[name="theme-color"]') || document.head.appendChild(Object.assign(document.createElement("meta"), { name: "theme-color" }));
    meta.content = t.bg;
    hooks.theme.forEach((fn) => fn(t));
  }

  // ------------------------------------------------------------------ data model
  const RAW = window.TJ_DATA || { journal: [], notes: [], rules: [], checklist: [] };
  const CAL = window.TJ_CALENDAR || { events: [] };
  const REV = window.TJ_REVIEWS || { reviews: {}, briefs: {} };
  const NEWS = window.TJ_NEWS || { items: [] };

  function parsePnl(title) {
    const s = String(title || "").replace(/_/g, "-");
    const m = s.match(/([+-])?\s*\$\s*(-)?\s*([\d,]+(?:\.\d+)?)/);
    if (!m) return null;
    const n = Number(m[3].replace(/,/g, ""));
    return m[1] === "-" || m[2] === "-" ? -n : n;
  }
  const parseR = (s) => { const m = String(s || "").match(/(-?\d+(?:\.\d+)?)\s*R\b/i); return m ? Number(m[1]) : null; };

  function classify(e) {
    const t = (e.title || "").toLowerCase();
    if (e.result) return { "Win": "win", "Loss": "loss", "Breakeven": "be", "No Trade": "none", "Study / Backtest": "study", "Account Blown": "blown" }[e.result] || "study";
    if (/blown/.test(t)) return "blown";
    if (/template|weekly view/.test(t)) return "study";
    if (/no trade/.test(t)) return "none";
    if (e.pnl == null) return "study";
    if (e.pnl === 0) return "none";
    if (Math.abs(e.pnl) < S.beThreshold) return "be";
    return e.pnl > 0 ? "win" : "loss";
  }
  const RES_LABEL = { win: "Win", loss: "Loss", be: "Breakeven", none: "No trade", study: "Study", blown: "Account blown" };
  const RES_CHIP = { win: "win", loss: "loss", be: "", none: "info", study: "acc", blown: "loss" };

  function modelOf(e) {
    if (e.po3) return e.po3;
    const m = (e.model || "").toLowerCase();
    if (!m) return null;
    if (/2pm/.test(m)) return "2pm 4H PO3";
    if (/asia/.test(m) && !/9:30/.test(m)) return "Asia 6pm";
    if (/double purge|delayed/.test(m)) return "Double Purge / Delayed Reversal";
    if (/10\s*am\s*(will have the )?reversal|10am reversal|reversal/.test(m)) return "Reversal";
    if (/continuation/.test(m)) return "Continuation";
    if (/accumulation|consolidation/.test(m)) return "Accumulation / No Setup";
    return "Other";
  }
  const openOf = (e) => { const m = (e.model || "").toLowerCase(); return /9:30 manipulation/.test(m) ? "9:30 Manipulation" : /9:30 expansion/.test(m) ? "9:30 Expansion" : null; };

  function textOf(blocks = [], acc = []) {
    for (const b of blocks) {
      if (b.html) acc.push(b.html.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"'));
      if (b.children) textOf(b.children, acc);
    }
    return acc;
  }
  function imagesOf(blocks = [], acc = []) {
    for (const b of blocks) { if (b.t === "img" && b.src) acc.push(b.src); if (b.children) imagesOf(b.children, acc); }
    return acc;
  }

  let J = [];
  function buildJournal() {
    J = (RAW.journal || []).filter((e) => e.date && !e.fwPush).map((e) => {
      const pnl = typeof e.pnlFormula === "number" ? e.pnlFormula : parsePnl(e.title);
      const x = Object.assign({}, e, { pnl });
      x.res = classify(x);
      x.traded = ["win", "loss", "be", "blown"].includes(x.res);
      x.r = e.rMultiple ?? parseR(e.rr);
      x.m = modelOf(x); x.open = openOf(x);
      x.text = textOf(e.blocks).join("\n");
      x.images = (e.outcome || []).concat(imagesOf(e.blocks));
      x.d = parseISO(e.date);
      return x;
    }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  buildJournal();
  const byDate = () => { const m = {}; for (const e of J) (m[e.date] ||= []).push(e); return m; };

  // ------------------------------------------------------------------ stats
  function stats(list = J) {
    const t = list.filter((e) => e.traded && e.pnl != null);
    const wins = t.filter((e) => e.res === "win"), losses = t.filter((e) => e.res === "loss" || (e.res === "blown" && e.pnl < 0));
    const sum = (a) => a.reduce((s, e) => s + (e.pnl || 0), 0);
    const gw = sum(wins), gl = Math.abs(sum(losses));
    let eq = 0, peak = 0, mdd = 0; const curve = [];
    for (const e of t) { eq += e.pnl; peak = Math.max(peak, eq); mdd = Math.min(mdd, eq - peak); curve.push({ date: e.date, v: eq, p: e.pnl }); }
    let cur = 0, curType = null, bestW = 0, worstL = 0, run = 0, runT = null;
    for (const e of t) {
      const k = e.res === "win" ? "w" : e.res === "be" ? null : "l";
      if (!k) continue;
      if (k === runT) run++; else { run = 1; runT = k; }
      if (k === "w") bestW = Math.max(bestW, run); else worstL = Math.max(worstL, run);
    }
    cur = run; curType = runT;
    const rs = t.map((e) => e.r).filter((x) => typeof x === "number");
    return {
      days: t.length, net: sum(t), wins: wins.length, losses: losses.length, be: t.filter((e) => e.res === "be").length,
      noTrade: list.filter((e) => e.res === "none").length, study: list.filter((e) => e.res === "study").length,
      winRate: wins.length + losses.length ? wins.length / (wins.length + losses.length) : 0,
      pf: gl ? gw / gl : gw ? Infinity : 0, avgW: wins.length ? gw / wins.length : 0, avgL: losses.length ? -gl / losses.length : 0,
      best: t.length ? Math.max(...t.map((e) => e.pnl)) : 0, worst: t.length ? Math.min(...t.map((e) => e.pnl)) : 0,
      exp: t.length ? sum(t) / t.length : 0, mdd, curve, streak: cur, streakType: curType, bestW, worstL,
      totalR: rs.reduce((a, b) => a + b, 0), rCount: rs.length, blown: list.filter((e) => e.res === "blown").length,
    };
  }

  // ------------------------------------------------------------------ formatting
  const money = (n, opts = {}) => {
    if (n == null || isNaN(n)) return "—";
    const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: opts.dec ?? (n % 1 ? 2 : 0), maximumFractionDigits: opts.dec ?? 2 });
    return `<span class="money">${n < 0 ? "−" : opts.plus === false ? "" : n > 0 ? "+" : ""}$${s}</span>`;
  };
  const moneyTxt = (n, dec) => (n == null ? "—" : `${n < 0 ? "−" : n > 0 ? "+" : ""}$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: dec ?? 2, minimumFractionDigits: dec ?? 0 })}`);
  const cls = (n) => (n > 0 ? "win" : n < 0 ? "loss" : "be");
  const pct = (x, d = 0) => (isFinite(x) ? (x * 100).toFixed(d) + "%" : "∞");
  const fmtDate = (s, o = { weekday: "short", month: "short", day: "numeric" }) => parseISO(s).toLocaleDateString("en-US", o);

  // time zones
  function tzParts(date, tz) {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short", hour12: false }).formatToParts(date).map((x) => [x.type, x.value]));
    return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, s: +p.second, wd: p.weekday, date: `${p.year}-${p.month}-${p.day}` };
  }
  const etNow = () => tzParts(new Date(), "America/New_York");
  const fmtTime = (date, tz) => date.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });

  // ------------------------------------------------------------------ charts (SVG)
  const tip = $("#tip");
  function bindTips(root) {
    $$("[data-tip]", root).forEach((el) => {
      el.addEventListener("mousemove", (ev) => { tip.innerHTML = el.dataset.tip; tip.classList.add("on"); tip.style.left = Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 10) + "px"; tip.style.top = ev.clientY + 14 + "px"; });
      el.addEventListener("mouseleave", () => tip.classList.remove("on"));
    });
  }
  function areaChart(points, { h = 220, w = 800, color = "var(--acc)", zero = true, labels = true } = {}) {
    if (!points.length) return `<div class="empty">No data yet</div>`;
    const vs = points.map((p) => p.v), min = Math.min(0, ...vs), max = Math.max(0, ...vs), span = max - min || 1;
    const pl = labels ? 56 : 4, pr = 8, pt = 10, pb = labels ? 24 : 4;
    const X = (i) => pl + (i / Math.max(1, points.length - 1)) * (w - pl - pr);
    const Y = (v) => pt + (1 - (v - min) / span) * (h - pt - pb);
    const line = points.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join("");
    const id = "g" + Math.random().toString(36).slice(2, 8);
    let grid = "";
    if (labels) for (let k = 0; k <= 4; k++) { const v = min + (span * k) / 4; grid += `<line x1="${pl}" x2="${w - pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${pl - 8}" y="${Y(v) + 4}" text-anchor="end" font-size="11">${esc(moneyTxt(Math.round(v)))}</text>`; }
    let xl = "";
    if (labels) { const step = Math.max(1, Math.floor(points.length / 6)); points.forEach((p, i) => { if (i % step === 0) xl += `<text x="${X(i)}" y="${h - 6}" text-anchor="middle" font-size="11">${esc(fmtDate(p.date, { month: "short", day: "numeric" }))}</text>`; }); }
    const dots = points.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="9" fill="transparent" data-tip="<b>${esc(fmtDate(p.date))}</b><br>Day ${esc(moneyTxt(p.p))} · Total ${esc(moneyTxt(p.v))}"/>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block" preserveAspectRatio="none">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".45"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
      ${grid}${zero ? `<line x1="${pl}" x2="${w - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line2)" stroke-dasharray="4 4"/>` : ""}
      <path d="${line}L${X(points.length - 1)},${Y(min)}L${X(0)},${Y(min)}Z" fill="url(#${id})"/>
      <path d="${line}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" class="draw"/>
      <circle cx="${X(points.length - 1)}" cy="${Y(points.at(-1).v)}" r="4.5" fill="${color}"/>${xl}${dots}</svg>`;
  }
  function sparkline(vals, color = "var(--acc)") {
    if (vals.length < 2) return "";
    const min = Math.min(...vals), max = Math.max(...vals), span = max - min || 1, w = 120, h = 34;
    const d = vals.map((v, i) => `${i ? "L" : "M"}${((i / (vals.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`).join("");
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function barChart(items, { h = 220, w = 800, fmt = moneyTxt, signed = true } = {}) {
    if (!items.length) return `<div class="empty">No data yet</div>`;
    const vs = items.map((i) => i.v), min = Math.min(0, ...vs), max = Math.max(0, ...vs), span = max - min || 1;
    const pl = 8, pr = 8, pt = 22, pb = 30, bw = (w - pl - pr) / items.length;
    const Y = (v) => pt + (1 - (v - min) / span) * (h - pt - pb);
    const bars = items.map((it, i) => {
      const x = pl + i * bw + bw * 0.18, y = Math.min(Y(it.v), Y(0)), hh = Math.max(2, Math.abs(Y(it.v) - Y(0)));
      const c = it.color || (signed ? (it.v >= 0 ? "var(--win)" : "var(--loss)") : "var(--acc)");
      return `<rect x="${x}" y="${y}" width="${bw * 0.64}" height="${hh}" rx="6" fill="${c}" opacity=".9" data-tip="<b>${esc(it.label)}</b><br>${esc(fmt(it.v))}${it.sub ? "<br>" + esc(it.sub) : ""}"/>
        <text x="${x + bw * 0.32}" y="${h - 10}" text-anchor="middle" font-size="11">${esc(it.label)}</text>
        <text x="${x + bw * 0.32}" y="${it.v >= 0 ? y - 6 : y + hh + 14}" text-anchor="middle" font-size="11" style="fill:var(--ink)">${esc(fmt(it.v))}</text>`;
    }).join("");
    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block"><line x1="${pl}" x2="${w - pr}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--line2)"/>${bars}</svg>`;
  }
  function donut(parts, { size = 170, label = "", sub = "" } = {}) {
    const total = parts.reduce((s, p) => s + p.v, 0) || 1, r = 64, c = 2 * Math.PI * r;
    let off = 0;
    const segs = parts.filter((p) => p.v).map((p) => { const len = (p.v / total) * c; const s = `<circle r="${r}" cx="85" cy="85" fill="none" stroke="${p.color}" stroke-width="18" stroke-dasharray="${len - 2} ${c - len + 2}" stroke-dashoffset="${-off}" transform="rotate(-90 85 85)" data-tip="<b>${esc(p.label)}</b>: ${p.v} (${pct(p.v / total)})"/>`; off += len; return s; }).join("");
    return `<svg viewBox="0 0 170 170" width="${size}" height="${size}"><circle r="${r}" cx="85" cy="85" fill="none" stroke="var(--surface2)" stroke-width="18"/>${segs}<text x="85" y="84" text-anchor="middle" font-size="26" style="fill:var(--ink);font-family:var(--font-num);font-weight:700">${esc(label)}</text><text x="85" y="104" text-anchor="middle" font-size="11">${esc(sub)}</text></svg>`;
  }
  function ring(v, { size = 120, color = "var(--acc)", label = "", sub = "" } = {}) {
    const r = 50, c = 2 * Math.PI * r, len = Math.max(0, Math.min(1, v)) * c;
    return `<svg class="ring" viewBox="0 0 120 120" width="${size}" height="${size}"><circle r="${r}" cx="60" cy="60" fill="none" stroke="var(--surface2)" stroke-width="10"/><circle r="${r}" cx="60" cy="60" fill="none" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${len} ${c}" transform="rotate(-90 60 60)"/><text x="60" y="64" text-anchor="middle" font-size="24" style="fill:var(--ink);font-family:var(--font-num);font-weight:700">${esc(label)}</text><text x="60" y="82" text-anchor="middle" font-size="10">${esc(sub)}</text></svg>`;
  }

  // ------------------------------------------------------------------ Notion block renderer
  let LB = { list: [], i: 0 };
  function renderBlocks(blocks = [], ctx = {}) {
    let out = "", list = null;
    const close = () => { if (list) { out += `</${list}>`; list = null; } };
    for (const b of blocks) {
      const kids = b.children?.length ? renderBlocks(b.children, ctx) : "";
      if (b.t === "bul" || b.t === "num") {
        const tag = b.t === "bul" ? "ul" : "ol";
        if (list !== tag) { close(); out += `<${tag}>`; list = tag; }
        out += `<li>${b.html || ""}${kids}</li>`; continue;
      }
      close();
      switch (b.t) {
        case "p": out += b.html ? `<p>${b.html}</p>${kids}` : `<p></p>${kids}`; break;
        case "h1": case "h2": case "h3": case "h4": {
          const tag = b.t === "h4" ? "h4" : b.t;
          out += b.toggle || (kids && b.toggle !== false && b.children?.length) ? `<details ${ctx.open ? "open" : ""}><summary><${tag} style="display:inline">${b.html}</${tag}></summary>${kids}</details>` : `<${tag}>${b.html}</${tag}>${kids}`; break;
        }
        case "toggle": out += `<details ${ctx.open ? "open" : ""}><summary>${b.html}</summary>${kids}</details>`; break;
        case "quote": out += `<blockquote>${b.html}${kids}</blockquote>`; break;
        case "callout": out += `<div class="callout"><span>${esc(b.icon || "💡")}</span><div>${b.html}${kids}</div></div>`; break;
        case "todo": out += `<div class="todo ${b.checked ? "done" : ""}"><input type="checkbox" disabled ${b.checked ? "checked" : ""}><span>${b.html}</span></div>${kids}`; break;
        case "code": out += `<pre><code>${b.html}</code></pre>`; break;
        case "hr": out += `<hr>`; break;
        case "img": if (b.src) out += `<img src="${esc(b.src)}" loading="lazy" data-lb alt="">${b.caption ? `<p class="mut">${b.caption}</p>` : ""}`; break;
        case "pdf": case "file": out += b.src ? `<a class="file" href="${esc(b.src)}" target="_blank" rel="noopener">📄 ${esc(b.name || "File")}</a><br>` : `<span class="file">📄 ${esc(b.name || "File")} <span class="mut">(open in Notion)</span></span><br>`; break;
        case "link": out += `<a class="file" href="${esc(b.href)}" target="_blank" rel="noopener">🔗 ${esc(b.href)}</a><br>`; break;
        case "page": case "pagelink": { const n = (RAW.notes || []).find((x) => x.id.replace(/-/g, "") === String(b.id).replace(/-/g, "")); out += `<div class="pagelink" data-page="${esc(b.id)}">📄 ${esc(b.title || n?.title || "Linked page")}</div><br>`; break; }
        case "db": out += `<div class="file">🗂️ ${esc(b.title || "Database")}</div>`; break;
        case "table": out += `<table>${(b.children || []).map((r, i) => `<tr>${(r.cells || []).map((c) => (i === 0 && b.header ? `<th>${c}</th>` : `<td>${c}</td>`)).join("")}</tr>`).join("")}</table>`; break;
        case "equation": out += `<pre>${b.html}</pre>`; break;
        default: if (kids) out += kids;
      }
    }
    close();
    return out;
  }
  function wireContent(root) {
    const imgs = $$("img[data-lb]", root);
    imgs.forEach((img, i) => img.addEventListener("click", () => openLightbox(imgs.map((x) => x.getAttribute("src")), i)));
    $$("[data-page]", root).forEach((el) => el.addEventListener("click", () => {
      const id = el.dataset.page.replace(/-/g, "");
      const n = (RAW.notes || []).find((x) => x.id.replace(/-/g, "") === id);
      closeDrawer();
      if (n) location.hash = "#lit/" + n.id; else window.open("https://www.notion.so/" + id, "_blank");
    }));
    bindTips(root);
  }
  function openLightbox(list, i) {
    LB = { list, i };
    const lb = $("#lightbox");
    const show = () => { $("img", lb).src = LB.list[LB.i]; $(".cnt", lb).textContent = `${LB.i + 1} / ${LB.list.length}`; };
    show(); lb.classList.add("on");
    lb.onclick = (e) => { if (e.target === lb || e.target.tagName === "IMG") lb.classList.remove("on"); };
    $(".prev", lb).onclick = (e) => { e.stopPropagation(); LB.i = (LB.i - 1 + LB.list.length) % LB.list.length; show(); };
    $(".nxt", lb).onclick = (e) => { e.stopPropagation(); LB.i = (LB.i + 1) % LB.list.length; show(); };
  }
  document.addEventListener("keydown", (e) => {
    const lb = $("#lightbox");
    if (lb.classList.contains("on")) {
      if (e.key === "Escape") lb.classList.remove("on");
      if (e.key === "ArrowLeft") $(".prev", lb).click();
      if (e.key === "ArrowRight") $(".nxt", lb).click();
      return;
    }
    if (e.key === "Escape") closeDrawer();
  });

  // ------------------------------------------------------------------ drawer
  function openDrawer(html, onReady) {
    const d = $("#drawer");
    d.innerHTML = html;
    d.classList.add("on"); d.setAttribute("aria-hidden", "false");
    $("#scrim").classList.add("on");
    $$("[data-close]", d).forEach((b) => (b.onclick = closeDrawer));
    wireContent(d);
    onReady && onReady(d);
  }
  function closeDrawer() { $("#drawer").classList.remove("on"); $("#scrim").classList.remove("on"); $("#drawer").setAttribute("aria-hidden", "true"); }
  $("#scrim").onclick = closeDrawer;

  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), 2600); }

  // ------------------------------------------------------------------ nav + router
  const NAV = [
    ["home", "Today"], ["cycles", "Cycles"], ["calendar", "Calendar"], ["review", "Daily Review"], ["analytics", "Analytics"], ["sim", "Risk Simulator"], null,
    ["playbook", "Playbook"], ["lit", "LIT Lab"], ["learn", "Learn"], ["mindset", "Mindset"], ["news", "Economics"], null,
    ["card", "P&L Card"], ["studio", "Studio"], ["settings", "Settings"],
  ];
  const TABBAR = { home: "Today", cycles: "Cycles", calendar: "Calendar", learn: "Learn" }; // phone tab bar; everything else is under More
  function buildNav() {
    const nav = $("#nav");
    nav.insertAdjacentHTML("beforeend", NAV.map((n) => (n ? `<a class="nav${TABBAR[n[0]] ? " tab" : ""}" href="#${n[0]}" data-v="${n[0]}" title="${n[1]}">${ICONS[n[0]]}<span class="lbl">${n[1]}</span></a>` : `<div class="sep"></div>`)).join("") + `<button class="nav tab more" id="navMore" type="button">${ICONS.more}<span class="lbl">More</span></button><div class="foot" id="navFoot"></div>`);
    $("#navMore").onclick = () => App.NQ.palette(true);
    updateFoot();
  }
  function updateFoot() {
    const f = $("#navFoot"); if (!f) return;
    const at = RAW.syncedAt ? new Date(RAW.syncedAt) : null;
    f.innerHTML = at ? `Notion synced<br><b>${at.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</b>` : RAW.snapshot ? `Snapshot ${esc(RAW.snapshot)}<br>Run sync for full pages` : "";
  }
  const VIEWS = {};
  function route() {
    const [v, ...rest] = (location.hash.slice(1) || "home").split("/");
    const view = VIEWS[v] ? v : "home";
    $$("nav.side a.nav").forEach((a) => a.classList.toggle("on", a.dataset.v === view));
    $("#navMore").classList.toggle("on", !TABBAR[view]);
    const main = $("#main");
    main.innerHTML = "";
    main.className = "view";
    VIEWS[view](main, rest);
    hooks.route.forEach((fn) => fn(view, main));
    $$(".card", main).forEach((c, i) => c.style.setProperty("--i", Math.min(i, 12)));
    wireContent(main);
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ sync (server mode)
  const SERVER = location.protocol.startsWith("http");
  async function triggerSync(btn) {
    if (!SERVER) { toast("Open the dashboard through the launcher (http://localhost:4848) to sync from here"); return; }
    btn && btn.classList.add("spin");
    try {
      const r = await fetch("/api/sync", { method: "POST" });
      if (r.status === 409) toast("Sync already running…"); else toast("Syncing with Notion…");
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        const s = await (await fetch("/api/status")).json();
        if (!s.running) { toast(s.lastOk ? "Synced. Reloading…" : "Sync finished with errors (see terminal)"); setTimeout(() => location.reload(), 700); return; }
      }
    } catch { toast("Sync server not reachable"); }
    btn && btn.classList.remove("spin");
  }

  function topbar(title, sub, extra = "") {
    return `<div class="topbar"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="grow"></div>${extra}
      <span class="pill" id="clk"></span><span class="st-tools" id="stTools"></span>
      <button class="btn sm ghost" id="privBtn" title="Hide amounts">${ICONS.eye}</button>
      <button class="btn sm" id="syncBtn" title="Sync Notion">${ICONS.sync}<span>Sync</span></button></div>`;
  }
  function wireTopbar(root) {
    const pb = $("#privBtn", root), sb = $("#syncBtn", root);
    if (pb) pb.onclick = () => { S.privacy = !S.privacy; save(); applyTheme(); };
    if (sb) sb.onclick = () => triggerSync(sb);
    tickClock();
  }
  function tickClock() {
    const c = $("#clk"); if (!c) return;
    const now = new Date();
    c.innerHTML = `ET <b>${fmtTime(now, "America/New_York")}</b> · Local <b>${fmtTime(now, S.localTz)}</b>`;
  }
  setInterval(tickClock, 15000);

  // ------------------------------------------------------------------ public API
  window.App = {
    $, $$, esc, pad, iso, parseISO, addDays, MONTHS, DOW, ICONS, THEMES, FONTS, DEFAULTS,
    get S() { return S; }, set S(v) { S = v; }, save, store, applyTheme,
    RAW, CAL, REV, NEWS, themeKey, theme, hooks, NAV, get J() { return J; }, buildJournal, byDate, stats, classify, RES_LABEL, RES_CHIP, parsePnl, textOf, imagesOf,
    money, moneyTxt, cls, pct, fmtDate, tzParts, etNow, fmtTime,
    areaChart, sparkline, barChart, donut, ring, bindTips,
    renderBlocks, wireContent, openLightbox, openDrawer, closeDrawer, toast,
    VIEWS, route, topbar, wireTopbar, triggerSync, SERVER, updateFoot,
    start() {
      applyTheme(); buildNav();
      window.addEventListener("hashchange", route);
      route();
      if (SERVER) setInterval(async () => { // pick up background syncs
        try { const s = await (await fetch("/api/status")).json(); if (s.lastEnd && s.lastOk && s.lastEnd > (window._seenSync ||= s.lastEnd)) location.reload(); } catch {}
      }, 60000);
    },
  };
})();
