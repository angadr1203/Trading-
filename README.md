# ar15.nq

Personal trading dashboard connected to the Notion Trading Journal. NQ · LIT x AMD · 4H PO3.

```
dashboard/   static dashboard (open in a browser, no build step)
sync/        Notion + ForexFactory sync, daily Claude review, local server
launch/      auto-open Mon–Fri when the laptop is opened (macOS / Windows)
lit-amd-90-day-protocol/   previous 90-day protocol tracker
```

## Tabs

| Tab | What it shows |
|---|---|
| Today | Greeting, quote of the day, countdown to the next session event (ET + local), session map 6pm→5pm ET with news markers, today's red/orange news, KPIs, equity curve, this week, checklist progress, morning brief, last journal entry, LIT practice streak |
| Calendar | Month grid with P&L, model, chart thumbnail per day and weekly totals; year heatmap. Click a day → full Notion page (charts, thoughts, properties, review) + "Open in Notion" |
| Daily Review | Each journal day graded against your rules. Claude coach review when a key is set; otherwise a keyword rule-check (FOMO, revenge/tilt, full port, impatience, removed limit, moved stop, against bias, overtrading) |
| Analytics | Equity, drawdown, P&L by weekday / month / model / 9:30 behaviour, outcome mix, daily distribution, what mistakes cost, edge report |
| Playbook | Interactive pre-trade checklist (per day), 10am 4H PO3, time map ET→local, models, entries, key-level confluences, model scoreboard. Everything editable with ✎ Edit |
| LIT Lab | All Trading Notes (LIT / Ursus, LIT Practice, PO3 / QT / MMXM) in a reader; practice pages reviewed against your LIT notes |
| Mindset | Quotes, hard rules with a daily pledge, psychology sections, days since last blown account / red-flag session, post-loss reset timer. Everything editable with ✎ Edit |
| Economics | **Economic calendar**: ForexFactory red + orange folder events for this and next week (ET + local), next red-folder countdown. **Headlines**: a daily briefing of the 20 most important things moving NQ / ES — headline, short explanation and why it matters — researched by Claude with web search at 07:30 and 09:10 ET on weekdays (or on demand with Refresh briefing). Needs `ant auth login` or `ANTHROPIC_API_KEY` in `sync/.env` (billed per run); without it the tab shows an automatically ranked top 20 from Yahoo Finance, CNBC, MarketWatch, the Fed and Google News |
| P&L Card | Shareable card: day / week / month / year / all / custom, $ / R / %, classic / minimal / calendar layouts, 1:1 · 4:5 · 16:9 · 9:16, backgrounds incl. your own image, accent, fields; PNG download or copy |
| Themes & Settings | 53 themes in 6 groups, favourites, shuffle, new theme every morning, accents, fonts, radius, glass blur, animated / still / solid / image background, privacy blur, BE threshold, account size, time zone, backup |

Playbook and Mindset start from the Notion pages (Trading Dashboard HQ → Rules & Psychology / Checklist & Models). Edits made in the dashboard are saved to `dashboard/data/content.js` and used by the daily review; "Reset to Notion" reloads the Notion version.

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

`dashboard/data/*.js` and `dashboard/media/` are generated by the sync. `sync/.env` and `sync/cache/` are git-ignored.
