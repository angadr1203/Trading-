/* ar15.nq — extra themes and font pairs. Each theme: group, name, desc, bg, bg2, acc, acc2, glow3, ink, mut, dim, font, [grad], [light], [accInk] */
(function () {
  "use strict";
  const A = window.App;

  Object.assign(A.FONTS, {
    sora: { label: "Sora / Inter", display: '"Sora", "Inter", sans-serif', body: '"Inter", system-ui, sans-serif', css: "family=Sora:wght@500;600;700&family=Inter:wght@400;500;600;700" },
    geist: { label: "Geist", display: '"Geist", "Inter", sans-serif', body: '"Geist", system-ui, sans-serif', css: "family=Geist:wght@400;500;600;700" },
    unbounded: { label: "Unbounded / Inter", display: '"Unbounded", sans-serif', body: '"Inter", system-ui, sans-serif', css: "family=Unbounded:wght@500;600;700&family=Inter:wght@400;500;600;700" },
    dmserif: { label: "DM Serif / DM Sans", display: '"DM Serif Display", Georgia, serif', body: '"DM Sans", system-ui, sans-serif', css: "family=DM+Serif+Display&family=DM+Sans:wght@400;500;700" },
    cormorant: { label: "Cormorant / Inter", display: '"Cormorant Garamond", Georgia, serif', body: '"Inter", system-ui, sans-serif', css: "family=Cormorant+Garamond:wght@500;600;700&family=Inter:wght@400;500;600;700" },
    orbitron: { label: "Orbitron / Rajdhani", display: '"Orbitron", sans-serif', body: '"Rajdhani", system-ui, sans-serif', css: "family=Orbitron:wght@500;600;700&family=Rajdhani:wght@400;500;600;700" },
    bricolage: { label: "Bricolage Grotesque", display: '"Bricolage Grotesque", sans-serif', body: '"Bricolage Grotesque", system-ui, sans-serif', css: "family=Bricolage+Grotesque:wght@400;500;600;700" },
  });

  const GROUP = { obsidian: "Dark", gold: "Luxury", aurora: "Nature", tokyo: "Neon", sakura: "Neon", emerald: "Luxury", ronin: "Dark", sunset: "Neon", ocean: "Nature", noir: "Minimal", glass: "Light", ivory: "Light" };
  Object.entries(GROUP).forEach(([k, g]) => A.THEMES[k] && (A.THEMES[k].group = g));

  const T = (group, name, desc, bg, bg2, acc, acc2, glow3, ink, mut, dim, font, extra = {}) => ({ group, name, desc, bg, bg2, acc, acc2, glow3, ink, mut, dim, font, ...extra });
  const NEW = {
    // Dark
    midnightink: T("Dark", "Midnight Ink", "Indigo ink on black paper", "#0a0e1a", "#111729", "#818cf8", "#c7d2fe", "#1e3a8a", "#eef0ff", "#9aa2c4", "#636b8c", "editorial"),
    deepspace: T("Dark", "Deep Space", "Nebula over the void", "#04040a", "#0b0b16", "#a78bfa", "#67e8f9", "#f0abfc", "#f1efff", "#a19fc2", "#686688", "sora", { grad: "radial-gradient(ellipse at 30% 10%, #1b1240 0%, #04040a 60%)" }),
    storm: T("Dark", "Thunderstorm", "Charged, cold, electric", "#0a0d12", "#131820", "#a5b4fc", "#e0e7ff", "#6366f1", "#eef1f8", "#9ea6b8", "#666e80", "geist"),
    obsidianteal: T("Dark", "Obsidian Teal", "Black glass, teal edge", "#060b0c", "#0d1517", "#14b8a6", "#99f6e4", "#0e7490", "#e8faf8", "#93b3b0", "#5a7775", "grotesk", { accInk: "#032321" }),
    eclipse: T("Dark", "Eclipse", "Corona gold around a black sun", "#07060a", "#110f16", "#fbbf24", "#fde68a", "#7c3aed", "#f7f3ea", "#a8a094", "#6c665d", "unbounded", { accInk: "#1f1500", grad: "radial-gradient(circle at 50% -30%, #3b2a08 0%, #07060a 55%)" }),

    // Luxury
    onyx: T("Luxury", "Onyx & Champagne", "Private bank after hours", "#09090a", "#141414", "#e8c98a", "#fff1d0", "#8a6d3b", "#f6f1e7", "#a9a296", "#6e695f", "dmserif", { accInk: "#1b1406", grad: "radial-gradient(ellipse at 90% -10%, #2b2416 0%, #09090a 55%)" }),
    royal: T("Luxury", "Royal Navy", "Navy blazer, gold buttons", "#070b18", "#0e1428", "#c9a227", "#e9d48a", "#1d4ed8", "#eef1fb", "#98a2c0", "#5e6788", "cormorant", { accInk: "#1a1503" }),
    bordeaux: T("Luxury", "Bordeaux", "Aged wine, velvet booth", "#12070a", "#1d0d12", "#c0284f", "#f2b8c6", "#7c2d12", "#fbeff2", "#c0a0a8", "#81636b", "editorial"),
    platinum: T("Luxury", "Platinum", "Brushed metal, cold money", "#0d0f12", "#171a1f", "#cbd5e1", "#94a3b8", "#475569", "#f1f5f9", "#a0aab8", "#667080", "geist", { accInk: "#0b0d10" }),
    blackmarble: T("Luxury", "Black Marble", "Marble floor, gold veins", "#0a0a0c", "#151519", "#d4af37", "#e5e7eb", "#3f3f46", "#fafafa", "#a1a1aa", "#6b6b74", "cormorant", { accInk: "#141003" }),
    rosegold: T("Luxury", "Rose Gold", "Soft metal, warm night", "#100b0c", "#1b1314", "#e8a598", "#f7d4cc", "#b76e79", "#fcf1ee", "#bba4a0", "#7f6a66", "dmserif", { accInk: "#2a1410" }),

    // Neon
    cyber: T("Neon", "Cyberpunk", "Yellow chrome, cyan rain", "#0a0a12", "#13131f", "#fcee0a", "#00f0ff", "#ff003c", "#f5f5ff", "#a6a6c2", "#6a6a88", "orbitron", { accInk: "#0a0a12" }),
    synthwave: T("Neon", "Synthwave", "Outrun sunset grid", "#12061f", "#1c0b2e", "#ff2bd6", "#ffb800", "#00e5ff", "#fff0fd", "#bba3c7", "#7c6690", "unbounded", { grad: "linear-gradient(180deg, #2a0b45 0%, #12061f 60%, #1a0624 100%)" }),
    matrix: T("Neon", "Matrix", "Green code, black screen", "#020804", "#07130b", "#22ff88", "#a3ffcf", "#00b35a", "#e6ffef", "#8fbfa0", "#567a63", "mono", { accInk: "#021a0c" }),
    electric: T("Neon", "Electric Blue", "High voltage", "#030712", "#0a1122", "#3b82f6", "#38bdf8", "#7c3aed", "#eef4ff", "#95a3bf", "#5c6985", "sora"),
    lava: T("Neon", "Lava", "Molten orange, basalt black", "#0f0604", "#1a0b07", "#ff5a1f", "#ffb347", "#dc2626", "#fff3ec", "#c2a497", "#836b60", "unbounded", { accInk: "#1a0700" }),
    miami: T("Neon", "Miami Nights", "Pink neon, teal water", "#0b1020", "#131a30", "#ff6ec7", "#2de2e6", "#f9c80e", "#fdf2fb", "#a9aec8", "#6b7192", "clean"),

    // Nature
    banff: T("Nature", "Banff Glacier", "Lake Louise at dawn", "#061218", "#0c1d26", "#5eead4", "#bae6fd", "#0ea5e9", "#ecfbfd", "#93b4bd", "#5b7a83", "sora", { accInk: "#042f2e" }),
    forest: T("Nature", "Pine Forest", "Rockies treeline", "#07100b", "#0e1a13", "#4ade80", "#bbf7d0", "#a16207", "#edfdf3", "#97b8a2", "#5e7c68", "serif", { accInk: "#052e16" }),
    desert: T("Nature", "Desert Night", "Warm sand, cold stars", "#120d08", "#1d150d", "#f59e0b", "#fde68a", "#b45309", "#fdf6ea", "#bfae96", "#807058", "editorial", { accInk: "#1f1300" }),
    northern: T("Nature", "Northern Lights", "Green ribbons over the prairie", "#040d10", "#0a171c", "#34d399", "#a78bfa", "#22d3ee", "#eafcf5", "#8fb1a8", "#587a72", "grotesk", { accInk: "#022c1f", grad: "linear-gradient(170deg, #061f1c 0%, #040d10 45%, #120b26 100%)" }),

    // Minimal
    slate: T("Minimal", "Slate Pro", "Calm blue workstation", "#0f172a", "#162032", "#60a5fa", "#cbd5e1", "#334155", "#f1f5f9", "#94a3b8", "#64748b", "clean"),

    // Light
    cloud: T("Light", "Cloud", "Bright, airy, focused", "#f4f6fa", "#ffffff", "#2563eb", "#7c3aed", "#bfdbfe", "#0f172a", "#556074", "#8c96a8", "geist", { light: true }),
    paperwhite: T("Light", "Paper White", "Black ink, white page", "#fafafa", "#ffffff", "#111111", "#525252", "#e5e5e5", "#0a0a0a", "#525252", "#8a8a8a", "editorial", { light: true }),
    sand: T("Light", "Sandstone", "Warm desert daylight", "#f5efe6", "#fffaf3", "#c2410c", "#a16207", "#fed7aa", "#2a1d12", "#776552", "#a6937e", "editorial", { light: true }),
    lavender: T("Light", "Lavender Haze", "Lilac and light", "#f3f0fb", "#fcfbff", "#7c3aed", "#db2777", "#ddd6fe", "#1e1433", "#645a7d", "#998fb0", "sora", { light: true }),
  };
  for (const t of Object.values(NEW)) {
    if (!t.grad) t.grad = t.light ? `linear-gradient(135deg, ${t.bg} 0%, ${t.bg2} 55%, ${t.bg} 100%)` : `radial-gradient(ellipse at 15% -5%, color-mix(in srgb, ${t.acc} 22%, ${t.bg}) 0%, ${t.bg} 58%)`;
  }
  Object.assign(A.THEMES, NEW);
  A.THEME_GROUPS = ["Dark", "Luxury", "Neon", "Nature", "Minimal", "Light"];
})();
