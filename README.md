# Mise

A restaurant sim. You and Frank co-own two made-up Italian restaurants, **Il Margine** (fine dining) and **Trattoria Pronto** (high volume), and Blake runs them for you. They trade on real Sydney time: watch a service, read the books, and learn what moves the numbers.

**Open it:** https://woeman.github.io/mise/ (works best on a phone)

Mise started inside [Margin](https://woeman.github.io/margin/), the study app for first-year economics and finance, and now lives here as its own site. Margin links to it.

## What's in it

- **Two restaurants** trading in 15-minute steps on Sydney time, open Tuesday to Sunday. They catch up while you're away.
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
