# ar15.nq

Personal trading dashboard connected to the Notion Trading Journal. NQ · LIT x AMD · 4H PO3.

```
dashboard/   static dashboard (open in a browser, no build step)
sync/        Notion + ForexFactory sync, daily Claude review, local server
launch/      auto-open Mon–Fri when the laptop is opened (macOS / Windows)
lit-amd-90-day-protocol/   previous 90-day protocol tracker
```


## Cycles, Learn, Simulator and Studio

- **Cycles**: the current quarter of every cycle, yearly to nano, on the New York clock, plus the windows where 90-minute and micro are both in Q2 or both in Q3 (and when nano joins). It shows quarters only; the phase is read on the chart. Drag a dot on the clock to look ahead.
- **Learn**: one lesson a day on AMD, LIT, PO3 and some Quarterly Theory, spaced review, a searchable library and a PO3 trainer on generated prices.
- **Risk Simulator**: what position size does to an account, drawn from the traded days in the journal.
- **Studio** (sidebar, or the slider icon top right): a full page with a live preview. 34 complete looks, a new look every morning, Surprise me, colour pad and random palettes, **Fine-tune** (set every colour by hand: background, panels, text, accents, glow, lines, profit, loss, breakeven, warning, info; line strength, border width, shadow), your own picture or a preset as the backdrop, fonts, heading weight and spacing, surfaces, motion, page width, sidebar, Today widgets, undo and look codes. Looks are saved per device; a look code copies one to another device.
- **Today**: press the arrange icon to move, resize or hide widgets. Cmd+K searches pages, looks, lessons, notes and journal days.

Files: `dashboard/lessons.js`, `cycles.js`, `studio.js`, `studio.css`. Market holidays in `cycles.js` run to Good Friday 2027.

## Tabs

| Tab | What it shows |
|---|---|
| Today | Greeting, quote of the day, countdown to the next session event (ET + local), session map 6pm→5pm ET with news markers, today's red/orange news, KPIs, equity curve, this week, checklist progress, morning brief, last journal entry, LIT practice streak |
| Calendar | Month grid with P&L, model, chart thumbnail per day and weekly totals; year heatmap. Click a day → full Notion page (charts, thoughts, properties, review) + "Open in Notion" |
| Daily Review | Each journal day graded against your rules. Claude coach review when a key is set; otherwise a keyword rule-check (FOMO, revenge/tilt, full port, impatience, removed limit, moved stop, against bias, overtrading) |
| Trades | **Import CSV** (drag and drop or Choose a file). Recognised automatically: NinjaTrader *Trade Performance → Trades*, Tradovate *Performance* and *Orders*, TopstepX *Trades*, Rithmic / R\|Trader completed orders and most trade or fill lists; anything else, match the columns once. Fills are paired into round trips. A preview shows net, gross, fees, dates and duplicates before anything is saved; each import can be removed later. Add trades by hand, sort, filter, bulk tag, export CSV. Open a trade for setup, tags, mistakes, 1–5 star rating, notes, planned risk (R) and screenshots. Daily totals feed the Calendar, Today and P&L card |
| Analytics | With imported trades: **Overview** (net, gross, fees, win rate, profit factor, expectancy, avg win ÷ loss, max drawdown, equity curve, edge score, green days, best/worst day and trade, streaks, daily P&L, trade distribution, long vs short, day × hour heat map), **Reports** (by symbol, side, ET hour, weekday, session, holding time, size, setup, tag, mistake, month, account, result), **Risk & drawdown** (drawdown chart, time under water, longest drawdown, recovery factor, Sharpe, Sortino, SQN, Kelly, daily std dev, rolling 20-trade win rate / expectancy / profit factor, MAE / MFE and MFE capture from NinjaTrader exports). Filters: date range, symbol, side, account, setup/tag/mistake. **Journal days** keeps the Notion-day analytics |
| Playbook | Interactive pre-trade checklist (per day), 10am 4H PO3, time map ET→local, models, entries, key-level confluences, model scoreboard. Everything editable with ✎ Edit |
| LIT Lab | All Trading Notes (LIT / Ursus, LIT Practice, PO3 / QT / MMXM) in a reader; practice pages reviewed against your LIT notes |
| Mindset | Quotes, hard rules with a daily pledge, psychology sections, days since last blown account / red-flag session, post-loss reset timer. Everything editable with ✎ Edit |
| Economics | **Economic calendar**: ForexFactory red + orange folder events for this and next week (ET + local), next red-folder countdown. **Headlines**: the top 20 stories moving NQ / ES — today's red-folder releases first, then news ranked by impact (Fed, data, policy, mega-caps, AI), with opinion pieces and duplicates removed. Each has a short summary taken from the article and a "why it matters for NQ / ES" line. Free: Yahoo Finance (Reuters, Bloomberg, WSJ, Barron's, AP…), CNBC, MarketWatch, the Fed and Google News; no API key |
| P&L Card | Shareable card: day / week / month / year / all / custom, $ / R / %, classic / minimal / calendar layouts, 1:1 · 4:5 · 16:9 · 9:16, backgrounds incl. your own image, accent, fields; PNG download or copy |
| Settings | Trading (BE threshold, account size, time zone), data, privacy blur, phone access, backup. The look lives in Studio |

Playbook and Mindset start from the Notion pages (Trading Dashboard HQ → Rules & Psychology / Checklist & Models). Edits made in the dashboard are saved to `dashboard/data/content.js` and used by the daily review; "Reset to Notion" reloads the Notion version.


## Open on your phone

The dashboard server also accepts devices on your home Wi-Fi. Open **Themes & Settings** on the Mac. The "Open on your phone" card shows the address (for example `http://your-mac.local:4848`) and a 6-digit PIN. Open the address in Safari on the phone and enter the PIN once. Then use Share → Add to Home Screen. The Mac must be on and awake. For access away from home, install Tailscale (free personal plan) on the Mac and the phone; the card then also shows the Tailscale address. "New PIN" signs out every phone.

## Setup (once, ~5 minutes)

Requires Node.js 18+.

1. **Notion integration**
   - https://www.notion.so/profile/integrations → New integration (Internal) → copy the secret.
   - In Notion open **Trading Journal**, **Trading Notes** and **Trading Dashboard HQ** → `•••` → Connections → add the integration.
2. **Config**
   ```bash
   cd sync
   cp .env.example .env      # paste NOTION_TOKEN=...
   npm install
   ```
3. **Daily Claude review (optional)** — sign in once:
   ```bash
   ant auth login   # or set ANTHROPIC_API_KEY in sync/.env
   ```
   Without it the dashboard uses the built-in keyword rule-check. Reviews are written back to the Notion "Dashboard Review" property.
4. **First full sync** (downloads every page, chart image and the economic calendar):
   ```bash
   npm run sync:full
   ```
5. **Auto-open Mon–Fri**
   - macOS: keep the project in your home folder (e.g. `~/Trading`), not Documents / Desktop / Downloads — macOS blocks background apps from those folders. Then `bash ~/Trading/launch/mac/install.sh`
   - Windows (PowerShell): `powershell -ExecutionPolicy Bypass -File launch\windows\install.ps1`

   This keeps a local server running at http://localhost:4848 (syncs every 20 min on weekdays 5am–6pm and on the Sync button) and opens the dashboard in an app window the first time you're at the laptop after 5am each weekday. Open it manually any time with `launch/mac/open-dashboard.sh --force` or `open-dashboard.ps1 -Force`.

Without the launcher: `node sync/server.mjs` and open http://localhost:4848, or open `dashboard/index.html` directly (Sync button disabled).

## Notion journal properties

`P&L` (formula from the page title, e.g. `+$578`, `-$244`), `Result`, `Session`, `Daily Profile`, `10am PO3`, `Bias`, `Bias Correct`, `POI`, `Key Levels`, `Entry`, `R Multiple`, `Trades Taken`, `Account`, `Grade`, `Rules Followed`, `Emotion`, `Mistakes`, `Lesson`, `Dashboard Review`. All optional: the dashboard reads P&L from the title and fills gaps from the page text. If `Result` is set it overrides the automatic win / loss / BE classification (BE threshold in Settings, default $50).

## Data files

`dashboard/data/*.js` and `dashboard/media/` are generated by the sync. Imported trades are saved to `dashboard/data/trades.js` (and in the browser); trade screenshots to `dashboard/media/uploads/`. Both are git-ignored and are not touched by updates. `sync/.env` and `sync/cache/` are git-ignored.

## My Trading Framework

A separate section (`#framework`) for the LITxAMD framework: Command, Plan, Order blocks, Checklist, Setups, Review, Performance, Risk, 2027, Playbook, Definitions, Lectures, Automation.

- `dashboard/framework-content.js` holds the wording: hierarchy, playbook, checklists, criteria, lecture list, automation map.
- `dashboard/framework.js` holds the pages and rules; `dashboard/framework.css` the styles.
- `sync/framework.mjs` saves everything to `dashboard/data/framework.js` (private, not in git) and writes a journal page when you press Send to Notion. The Notion connection needs Insert content and Update content for that button.
- Mac and phone edits are merged record by record; the newest edit wins.
- Prices are typed by you. The terminal has no live NQ/ES price or volume feed, and no order is ever placed.

## Update (Mac)

```bash
curl -fsSL https://raw.githubusercontent.com/angadr1203/Trading-/claude/elegant-mendel-rh948j/launch/mac/update.sh | bash
```

Downloads the newest version, keeps your data, restarts the server and confirms the new version is running. The previous code is kept in `backups/`.
