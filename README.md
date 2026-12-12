# Mise

A restaurant sim. You and Frank co-own two made-up Italian restaurants, **Il Margine** (fine dining) and **Trattoria Pronto** (high volume), and Blake runs them for you. They trade on real Sydney time: watch a service, read the books, and learn what moves the numbers.

**Open it:** https://woeman.github.io/mise/ (works best on a phone)

Mise started inside [Margin](https://woeman.github.io/margin/), the study app for first-year economics and finance, and now lives here as its own site. Margin links to it.

ChatGPT, Gemini and Grok can add photos, music and trade-paper stories by following [AI-GUIDE.md](AI-GUIDE.md); what is still missing is in [dropins/WANTED.md](dropins/WANTED.md).

## What's in it

- **Cameras first**: the game opens on a CCTV view of the dining room, live during service and last night at speed when closed. Swipe between rooms, or tap the little map.
- **A working floor plan**: every table coloured by its stage, with a timer. Tap one to see the party and its running bill, dish by dish.
- **Menu and wine pricing** with food cost worked out from each dish's ingredients, colour-coded against a target.
- **Staff** rostered by role, with speed, upselling, training and morale. The tightest role is the bottleneck.
- **Decor and ambience**, plus a couple of silly late-game unlocks that switch off in class mode.
- **Idle by default**: Blake runs everything, and a while-you-were-away card and three one-tap ideas greet you when you come back.
- **Two restaurants** trading in 15-minute steps on Sydney time, open Tuesday to Sunday. They catch up while you're away.
- **The Pass**: a weekly trade paper, out every Monday. Its stories hint at the nights ahead (rain, a finals game, a critic, a tomato price spike, a heatwave), so a careful reader can plan menu, prices and staff before they arrive.
- **The books**: a double-entry journal, weekly summary, trial balance, a downloadable Excel file and a Xero import file. Monday is books day.
- **Learn with Blake**: short lessons that each use the restaurants to show one economics idea.
- **Daily Special** puzzle and **Read the Room**, a quick price-discrimination game.

Every price, cost and demand setting is a made-up game number.

## Run it locally

No build step. Open `index.html` in a browser, or serve the folder:

```bash
npm run serve      # then open http://localhost:4174
```

## Test it

```bash
npm install
npx playwright install chromium
npm test
```

See [`CLAUDE.md`](CLAUDE.md) for the project guide.
