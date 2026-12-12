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
| `index.html` | Page shell. Loads base.css, mise.css, game.css and luxe.css, then utils, bank, engine, mise, pass, screens, modes, karen, game, main. |
| `css/base.css` | Design tokens, fonts, page shell and small shared classes, taken from Margin. |
| `css/mise.css` | Mise's warm trattoria look (`body.warm`). |
| `css/game.css` | The phone-first game screens: top bar, bottom tabs, CCTV overlay, floor plan, menu, staff, decor. |
| `css/luxe.css` | Loaded last. The evening look: dark theme, Cormorant headings, photo header, brass buttons, Sim Hub hero (`.lx-*`). Change colours and type here. |
| `js/utils.js` | Small helpers: `esc`, `R`, `pick`, `shuf`, `nf`, `$$`, `pct`, `mk`. |
| `js/engine.js` | The engine (`SAM`): the two restaurants, the quarter-hour clock on Sydney time, catch-up while away, the double-entry journal, Monday consolidation, the .xlsx writer and the Xero CSV. No screen code. |
| `js/mise.js` | The game layer (`MISE`), registered into the engine with `SAM.setLayer`: dish and wine catalogue with ingredient-based food cost, guest types that order real dishes, roster by role and capacity, named staff, decor and ambience, the silly unlocks, the floor-plan replay (`floor`), forecasts and Blake's suggestions. No screen code. |
| `js/game.js` | The game screens (`MUI`): the title page (`#sam`: the 3D kitchen at work behind, net worth, the two venues and one Enter button, with CCTV as a small link), Cameras, Floor, Menu, Staff, Decor, More. The CCTV views are the 3D room (js/room3d.js) with the game's overlay on top; the floor plan is drawn in code. The cameras show overheard lines and kitchen shouts as subtitles, the home screen offers one complaint a night (answers kept in `st.m.kb.cp`): two nights in three it is one of Grok's 30 costed scenarios, where the choice posts any comp or refund to `481 Complaints: comps and refunds` and nudges reputation (0.03 stars a point) and staff morale (2 a point) through `M.complaint`; otherwise a quick one from diners.md that moves no money, and More shows three reviews a day. |
| `js/pass.js` | The Pass (`PASS`, `#sam-pass`): a weekly hospitality trade paper, out every Monday. Its stories foreshadow the real daily events `SAM.dayEvent` will draw (seeded by date, so the future is fixed): "This week" names the night (Tuesday to Sunday), "Further out" only says early, midweek or next weekend. Each story has Blake's reading (the event's real effect from `SAM.EV` and the levers that exist), past nights show how they went from `st.days`, plus a market report, a Trade school piece and two trade anecdotes that never hint. Unread issues show a card on the cameras screen and "New issue out" on More (`st.m.passRead`). Grok's extra stories come from `text/grok-bank/trade-magazine-*.json` via `npm run bank` (`BANK.magazine`); a story's body must say `{when}`. Never touches the books. |
| `js/screens.js` | Sim Hub and Blake's screens (`SAMUI`): Blake's photo portrait (`samFace`) and diners' portraits (`dinerFace`), the older drawn dining rooms, live and replayed service, the books. |
| `js/modes.js` | Learn lessons, the Daily Special and Read the Room (`SAMM`). Lessons link to the matching Margin notes. |
| `js/bank.js` | The writing bank (`BANK`): overheard lines by guest type, small complaints with three responses each, reviews, kitchen shouts, 30 table characters (`BANK.characters`: shown on one table in four on the floor plan, and their reviews join the reviews card), Il Margine's six regulars, 30 wine-list notes and 15 sommelier lines (`BANK.margine`), Trattoria Pronto's six regulars, 20 specials board lines and 15 waiter lines (`BANK.pronto`), and the Karen Battle text (24 diners: the second twelve, from `karen-battle-2.md`, have four unnamed lines each; that file's new staff moves join the five trees, and `TREE2`/`SAME2` in the script sort or skip each one), with diner stunts and staff counters. Generated from `text/grok-bank/diners.md`, `diners-2.md`, `complaints-1.md` (`BANK.scenarios`: 30 complaint scenarios with a diner type, the story and three costed choices; wine pairing, sommelier and risotto ones show only at Il Margine, family, frugal and kids' chips ones only at Trattoria Pronto), `il-margine-regulars.md`, `trattoria-pronto-regulars.md`, `kids-table.md` and `kids-table-2.md` (`BANK.overheard.kids`: kids'-table chatter, heard at family tables half the time), `karen-battle.md`, `karen-moves.md` and `karen-battle-2.md` by `npm run bank` (`scripts/build-bank.mjs`); edit the markdown, not this file. |
| `js/karen.js` | Karen Battle (`KAREN`, `#sam-karen`): an opt-in turn-based stand-off with an angry diner. A waiter's speed and upselling training and the venue's morale decide which moves they know; Blake brings Manager moves. A tree's moves past the sixth open only when that skill is maxed (morale 90+, Speed or Upsell 5). `SKILL` gives every diner its weak and resisted trees. Keeps a win/loss count in `st.m.kb`, never touches the books. From turn 2 a diner may pull a stunt (`WILD` in karen.js turns Grok's real-time effects into turn effects: a harder hit, a calmer temper, a kind of move off the table for a turn, or Blake called over); the next hand then holds a counter that answers it (`ANSWERS`), and Closing Statement ends the fight once the temper is at 20 or below. |
| `js/music.js` | Background music (`MUSIC`): eleven Gemini tracks in `music/` (prep, calm, fine, lunch, busy, slammed, close, late, after, office, battle; "after" plays on the game screens from 11 pm to 6 am, Sydney time, when no service is live) that follow the room's mood from `roomMood()` in game.js, and the screen from `route()` in screens.js (Karen Battle, books, Blake's office), with 3 s crossfades. Starts on the first tap; the topbar note button turns it off and remembers that in localStorage `mise-music`. |
| `js/main.js` | Hash router. |
| `js/room3d.js` | The 3D cameras (`ROOM3D`, an ES module with three.js from a CDN via the import map in index.html). Two venues, each built into its own group: Trattoria Pronto (the lab room's tilt-shift trattoria with ChatGPT's textures and the brick pizza oven) and Il Margine (marble floor, green panelling, velvet chairs, chandeliers, a piano, an open kitchen, a glass private room, a lit wine wall, and floor-to-ceiling glass onto a terrace over a painted harbour that `paintView` redraws for day, dusk and night). Each wall is its own group and is hidden whenever the camera is outside it, so cameras can look in from any side. `cams()` in game.js moves its one canvas into each camera box (`ROOM3D.mount`), picks the venue (`setVenue`) and the view by the game's camera id (`setCam`; each venue's ids are in `VENUES[id].cams`, plus `title`, a slow orbit of the kitchen, and `hero`), and sets the room with `setService({venue, open, level, phase, hour})`. Phases: `closed` (nobody in, lights low), `prep` (waiters set tables, chefs work), `meal` (the staff meal: everyone at one table with plates and cards), `service`, `close` (tables wiped, lights dimmer). Without WebGL the box shows a photo of the room. |
| `tests/smoke.js` | Playwright smoke test. |
| `lab/3d-room.html` | A standalone test of a tilt-shift 3D dining room seen through fixed security cameras (three.js from a CDN). It doesn't touch the game or its save. The game's own copy is js/room3d.js. |
| `art/batch-2/web/` | Phone-sized copies of ChatGPT's art batch 2 that the game loads: dish photos and wine labels on the Menu tab, table stage icons, Il Margine's room photos. Its README lists what is held back. |
| `art/batch-next/web/` | Phone-sized copies of ChatGPT's next batches: plates and drinks for both menus on the Menu tab (`DISH_ART`; burrata differs by venue) and the six regulars' portraits on the table card. Its README says how the portraits map to Grok's regulars. |
| `art/views/` | Gemini's six photographs of the view through Il Margine's glass (harbour at golden hour and at night, cliffs, vineyard, old town in the rain, city terrace). `web/` holds the 1600 px copies the 3D backdrop loads and the Decor tab's thumbnails. The harbour pair follows the hour; the Decor tab's "The view" card (Il Margine only, free, no effect on the books) picks another, saved in `st.m.view` and passed to `ROOM3D.setView`. Its README lists them. |
| `art/staff/web/` | Phone-sized copies of ChatGPT's staff portraits and morale icons from `art/staff/`, shown on the Staff tab (one face per person, by role) and the morale card, plus Frank on the Your share card in Blake's office. |
| `art/away/web/`, `art/wine/bottles/web/`, `art/textures/kitchen/web/` | Web copies of ChatGPT's away scenes (shown on the "While you were away" card and the title page), cellar bottles (on the wine list where the label matches, and a shelf on Il Margine's wine card) and kitchen textures (the 3D kitchen). Each folder's README says what's used. The roster portraits (`art/staff/roster/`) are in `art/staff/web/` as `r-*.webp` and add more faces on the Staff tab. `art/rivals/`, `art/title/chefs/` and `art/title-concepts/` are held for later. |

Code names (`SAM`, `SAMUI`, `samFace`, the `sam-` routes) date from when the manager was called Sam. Only the player-facing text changed to Blake.

## The game layer (Mise prototype)

- `#sam` opens the title page; its Enter button goes to the home tab: a CCTV camera of the dining room (or the floor plan, a setting). When a venue is closed the cameras show the room now, with the staff doing what the clock says (prep from three hours before opening, the staff meal in the last half hour, closing up for an hour after); last night's replay is one tap away, and the floor plan still replays last night. Tabs: `#sam-cams`, `#sam-floor`, `#sam-menu`, `#sam-staff`, `#sam-decor`, `#sam-more`. The trade paper is `#sam-pass`, reached from More. `#sam-fine` and `#sam-pizza` pick a venue. The old home is `#sam-blake` (Blake's office).
- Game state is `st.m` in the same save. `MISE.ensure` adds it to old saves on load, so existing players keep their books. Bump `st.m.ver` (call `MISE.touch`) after any change so the cached menu view and forecasts refresh.
- With the layer on, a tick's takings and food cost come from actual parties ordering actual dishes (`MISE.orders`, seeded by tick), so the floor plan's bills are the same orders the books count. Demand still comes from the engine's curve, scaled by the menu's price level and ambience; capacity is the tightest role or the seats.
- Silly unlocks (orca tank, the moon) need net worth, are labelled fantasy, and do nothing while `st.m.classMode` is on.
- Purchases post to the journal: decor and unlocks to `160 Fit-out and decor` (an asset), training and staff meals to `480 Staff training and meals`, complaint comps and refunds to `481 Complaints: comps and refunds`, unlock upkeep to lease each Monday.
- Not built yet from the design doc: weekend lunch hours, the bottle shop, cellar stock and waste, rivals, weekly goals and the report card, custom dishes, lesson modes on the new engine, the art drop-in.

## The sim

- Routes: `#play` (Sim Hub), `#sam` (the default, the title page), `#sam-title`, `#sam-fine`, `#sam-pizza`, `#sam-books-{journal,week,nights,tb,xl,xero}`, `#sam-learn`, `#sam-learn-N`, `#sam-daily`, `#sam-room`. Margin redirects its old `#play` and `#sam…` links here.
- Don't use real restaurant names anywhere in this public repo. The restaurants and characters are made up.
- Will's spec: you and Frank co-own two Italian restaurants that Blake (bald, operations manager, $150k) runs. **Il Margine**: fine dining, 60 seats, 5 BOH and 10 FOH. **Trattoria Pronto**: high volume, 90 seats, 10 BOH and 20 FOH. Both open Tue–Sun, three 2-hour sittings from 5 pm; about 100/200 guests on Fri and Sat, 50/150 on other nights. Head chefs $120k, managers $90k, each owner draws about $200k a year. Tips: fine dining about $150 quiet and $300–500 busy; high volume about $100 quiet and $300–500 busy.
- **Monday is books day**: both restaurants are closed, takings from each restaurant's own till account are banked into the one business account (consolidation), the supplier, casual wages and tips are paid, salaries, rent and drawings go out, and the weekly summary is written.
- The engine runs in 15-minute ticks with seeded randomness, so watching live and coming back later give the same figures. It catches up at most 35 days. Never punish absence.
- Accounting rules shown to students: tips are a liability (held for staff), not revenue; casual wages and food are accrued at the service and paid on Monday; drawings reduce equity and never appear in the P&L.
- Every price, cost and demand setting is a made-up game number. Keep saying so in the UI. Real pay rates: point to the Fair Work Ombudsman's Pay Guide, don't quote them.
- The Xero export follows the manual journal import layout as we understand it (`*Narration, *Date, Description, *AccountCode, *TaxRate, *Amount, TrackingName1, TrackingOption1`). It hasn't been checked against Xero's own template, so the in-app guide tells students to compare headings first.
- `REST[rid].menu` and `REST[rid].price` still drive the lessons and the Daily Special, which use the simpler one-average-bill model in `SAM.service`. The live restaurants use the game layer's menu.
- Art style is warmer than the banknote look (`body.warm` in `css/mise.css`): terracotta awning, cream, basil and candlelight. Keep fonts the same.

## Checking your work

```bash
npm install
npx playwright install chromium
npm test
```

In a cloud session where Playwright can't download a browser, run `CHROME_PATH=/usr/bin/google-chrome npm test`.

Also open `index.html` in a browser (or `npm run serve`) and look at the screens you changed on a phone-sized window.
