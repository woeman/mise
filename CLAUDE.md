# Mise: project guide for Claude

Mise is a restaurant sim for Will, a lecturer who teaches first-year economics and finance and used to manage Italian restaurants. It began inside Margin (woeman/margin, the student study app) and became its own site so it can grow on its own. Margin stays the study tool and only links here. The plan for where Mise is heading (a detailed, daily check-in restaurant sandbox) lives in Will's design doc, not in this repo.

## Stack

- Static site: plain HTML, CSS and vanilla JavaScript. No framework, no build step.
- Hosted on GitHub Pages from the `main` branch root: https://woeman.github.io/mise/
- Fonts come from Google Fonts (Cinzel, EB Garamond, IM Fell English).
- State lives in `localStorage` under `margin-sam-v1`. The key keeps its Margin-era name on purpose: Margin and Mise are both served from woeman.github.io, so players' saves carry over. Don't rename it without a migration. Wrap every storage access in try/catch.

## Files

| Path | What it holds |
|---|---|
| `index.html` | Page shell. Loads base.css and mise.css, then utils, engine, screens, modes, main. |
| `css/base.css` | Design tokens, fonts, page shell and small shared classes, taken from Margin. |
| `css/mise.css` | Mise's warm trattoria look (`body.warm`). |
| `js/utils.js` | Small helpers: `esc`, `R`, `pick`, `shuf`, `nf`, `$$`, `pct`, `mk`. |
| `js/engine.js` | The engine (`SAM`): the two restaurants, the quarter-hour clock on Sydney time, catch-up while away, the double-entry journal, Monday consolidation, the .xlsx writer and the Xero CSV. No screen code. |
| `js/screens.js` | Sim Hub and Blake's screens (`SAMUI`): artwork drawn in code (Blake, the two dining rooms), live and replayed service, the books. |
| `js/modes.js` | Learn lessons, the Daily Special and Read the Room (`SAMM`). Lessons link to the matching Margin notes. |
| `js/main.js` | Hash router. |
| `tests/smoke.js` | Playwright smoke test. |

Code names (`SAM`, `SAMUI`, `samFace`, the `sam-` routes) date from when the manager was called Sam. Only the player-facing text changed to Blake.

## The sim

- Routes: `#play` (Sim Hub), `#sam` (the default), `#sam-fine`, `#sam-pizza`, `#sam-books-{journal,week,nights,tb,xl,xero}`, `#sam-learn`, `#sam-learn-N`, `#sam-daily`, `#sam-room`. Margin redirects its old `#play` and `#sam…` links here.
- Don't use real restaurant names anywhere in this public repo. The restaurants and characters are made up.
- Will's spec: you and Frank co-own two Italian restaurants that Blake (bald, operations manager, $150k) runs. **Il Margine**: fine dining, 60 seats, 5 BOH and 10 FOH. **Trattoria Pronto**: high volume, 90 seats, 10 BOH and 20 FOH. Both open Tue–Sun, three 2-hour sittings from 5 pm; about 100/200 guests on Fri and Sat, 50/150 on other nights. Head chefs $120k, managers $90k, each owner draws about $200k a year. Tips: fine dining about $150 quiet and $300–500 busy; high volume about $100 quiet and $300–500 busy.
- **Monday is books day**: both restaurants are closed, takings from each restaurant's own till account are banked into the one business account (consolidation), the supplier, casual wages and tips are paid, salaries, rent and drawings go out, and the weekly summary is written.
- The engine runs in 15-minute ticks with seeded randomness, so watching live and coming back later give the same figures. It catches up at most 35 days. Never punish absence.
- Accounting rules shown to students: tips are a liability (held for staff), not revenue; casual wages and food are accrued at the service and paid on Monday; drawings reduce equity and never appear in the P&L.
- Every price, cost and demand setting is a made-up game number. Keep saying so in the UI. Real pay rates: point to the Fair Work Ombudsman's Pay Guide, don't quote them.
- The Xero export follows the manual journal import layout as we understand it (`*Narration, *Date, Description, *AccountCode, *TaxRate, *Amount, TrackingName1, TrackingOption1`). It hasn't been checked against Xero's own template, so the in-app guide tells students to compare headings first.
- Menu items (`REST[rid].menu`: name, price, food cost, share of guests who order it) drive the order ticker only. They are the hook for Will's opt-in menu designer later.
- Art style is warmer than the banknote look (`body.warm` in `css/mise.css`): terracotta awning, cream, basil and candlelight. Keep fonts the same.

## Checking your work

```bash
npm install
npx playwright install chromium
npm test
```

Also open `index.html` in a browser (or `npm run serve`) and look at the screens you changed on a phone-sized window.
