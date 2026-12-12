# Mise: guide for ChatGPT, Gemini and Grok

Mise is a restaurant sim for phones. You and Frank co-own two made-up Italian restaurants in Sydney that Blake,
the operations manager, runs for you: **Trattoria Pronto** (busy, casual, pizza oven, 90 seats) and **Il Margine**
(fine dining, 60 seats, a big wine list and a view through the glass). It is plain HTML and JavaScript, published
from `main` at https://woeman.github.io/mise/.

**You add photos, music and words. The game picks them up by itself.** You never edit code or data. Every file
you save goes in one of the drop-in folders below, under the rules shown. A GitHub check tests each file when you
save it and says exactly what to fix. After Will merges, GitHub converts photos to the game's own size and format,
rebuilds the game's writing bank and publishes, a few minutes later.

- This guide: https://raw.githubusercontent.com/woeman/mise/main/AI-GUIDE.md
- What is missing right now, by exact name: https://raw.githubusercontent.com/woeman/mise/main/dropins/WANTED.md
- The menus and wine lists (ids, names, prices): https://raw.githubusercontent.com/woeman/mise/main/js/mise.js
  (dishes are the `D("id","Name",...)` lines, wines the `W("id","Name",...)` lines)
- The Pass's existing stories, to match their style: https://raw.githubusercontent.com/woeman/mise/main/text/grok-bank/trade-magazine-1.json

---

## 1. The rules

1. **Save only into the drop-in folders** in the table below. Never change code (`js/`, `css/`, `index.html`,
   `lab/`), `text/grok-bank/`, other art folders, `dropins/slots.json`, `dropins/manifest.json`,
   `dropins/WANTED.md`, `scripts/`, `tools/`, `tests/` or `.github/`. The check fails a branch from `chatgpt/`,
   `grok/` or `gemini/` that touches anything else.
2. **Names**: lowercase letters, numbers and hyphens, plus the file type. Photos must use an id from WANTED.md,
   for example `incoming/wine-art/moscato.png`. Music and writing can have any name that says what it is and
   isn't already taken, for example `music/dropins/busy/friday-crowd.mp3` or
   `text/dropins/the-pass/rain-2026-12-14.json`. If a pull request for the same names is still open, pick others.
3. **Branch**: create a new branch from `main` named for you and the batch:
   `chatgpt/<what>-<yyyy-mm-dd>`, `grok/<what>-<yyyy-mm-dd>` or `gemini/<what>-<yyyy-mm-dd>`,
   for example `grok/the-pass-2026-12-14-a`. One batch per branch.
4. **Pull request**: open one pull request from your branch into `main`, titled for the batch
   ("The Pass: 8 rain and footy stories"). List the files in its description. Don't merge it; Will does.
5. **Check it**: after saving, open each file on the branch and make sure it isn't empty. If the "Drop-ins"
   check fails, it leaves a comment on the pull request saying what to fix. Fix it on the same branch.
6. **Can't save to GitHub?** Give Will the files as downloads with the exact names, or a zip, or (for text) each
   file in its own code block with its path above it. He can upload them on github.com (Add file, Upload files)
   into the same folder on a new branch.
7. **The world**, for every photo and every word:
   - **It's not a cartoon game.** Photos are realistic, like a good food or interiors photographer took them:
     real light, real plates and glass, shallow depth of field.
   - **Everything is made up.** Never use a real restaurant's, bar's, chef's or winery's name, and no real
     brands (no Campari, Aperol, social media apps, delivery apps). Rivals, critics and suppliers get invented
     names.
   - Australian spelling (flavour, colour, entrée). Figures are game numbers, never advice.
   - No real people's likenesses. No signatures or watermarks inside pictures.

## 2. Where everything goes

| What | Save to | Format and size | Who |
|---|---|---|---|
| Dish and drink photos | `incoming/dish-art/<dish-id>.png` | PNG, JPEG or WebP, square, 256×256 or bigger | ChatGPT, Gemini |
| Wine bottle photos | `incoming/wine-art/<wine-id>.png` | PNG, JPEG or WebP, tall 1:2, 160×320 or bigger | ChatGPT, Gemini |
| Music | `music/dropins/<mood>/<name>.mp3` (or `.m4a`) | instrumental, 2 to 4 minutes, under 6 MB | Gemini (Will uploads it) |
| The Pass: trade paper stories | `text/dropins/the-pass/<name>.json` | JSON, format below | Grok |

What each does once merged:

- **Dish and drink photos** show on the Menu tab beside a dish or drink that has no photo yet. Style: one plate
  or glass on the restaurant's table, seen from slightly above, warm evening light. Pronto is rustic (timber,
  checked cloth, terracotta); Il Margine is fine dining (white linen, fine china, crystal).
- **Wine bottle photos** show on the wine list beside a wine that has no picture yet. One bottle standing
  upright, label facing, filling the height, on a plain dark background. Print the wine's exact name from the
  list on the label (the one place words are wanted), with a made-up winery design.
- **Music** takes turns with that mood's own song. The moods (sub-folder names):
  `prep` before service, the room before opening; `calm` a quiet dinner at Trattoria Pronto; `fine` a quiet
  dinner at Il Margine; `lunch` a quiet room before 4 pm; `busy` a full room; `slammed` a packed room, nearly every
  table taken; `close` late at Il Margine as the room empties; `late` late at Trattoria Pronto as the room empties;
  `after` after closing time, 11 pm to 6 am; `office` the books, lessons and quick games; `battle` the Karen Battle
  (a turn-based stand-off with an angry diner, comic and tense).
  Style: Italian restaurant music, acoustic (guitar, mandolin, accordion, piano, upright bass, brushed drums),
  no singing, nothing from a film or another game.
- **The Pass** is the weekly hospitality trade paper, out every Monday. Its stories hint at real nights coming up
  in the game, so a story is filed under the event it hints at.

### The Pass stories: `text/dropins/the-pass/<name>.json`

```json
{
  "stories": {
    "rain": [
      {
        "headline": "Umbrellas out for a soggy night",
        "standfirst": "Casual rooms expect a full house as the weather turns, while white tablecloths go quiet.",
        "body": "A band of steady rain is due to roll in {when}. Booking sheets at the busier trattorias filled by lunchtime, and one owner said the dough order had doubled. Quieter dining rooms expect a few late cancellations."
      }
    ]
  },
  "around": [
    "A new pasta bar on the waterfront says its cacio e pepe now has a waiting list."
  ]
}
```

- `stories` keys are the game's events: `rain` (rain: casual rooms busier, fine dining quieter), `footy` (a big
  footy final: the trattoria fills, fine dining quiet), `critic` (a food critic is in town: more people want a table at Il Margine), `tomato` (tomato prices jump: every plate costs more to make),
  `heat` (a heatwave: too hot to go out, fewer guests at both), `hols` (school holidays: families out),
  `fest` (a street festival nearby: more walk-ins at both), `none` (a quiet, ordinary week).
- Each story has exactly `headline` (12 to 70 characters, sentence case), `standfirst` (30 to 160 characters,
  one sentence) and `body` (120 to 600 characters, three or four sentences).
- Every body except a `none` story must contain `{when}` exactly once, where the night goes ("rain is due
  {when}"). The game puts "on Thursday" or "late next week" there. Never put `{when}` in the headline or
  standfirst, and never name a day yourself.
- `around` is optional: up to 20 one-line trade anecdotes (20 to 200 characters) for the "Around the trade"
  column. These never hint at a coming night.
- Hint, don't spell out what the player should do. Name invented rivals, suppliers and critics only.

## 3. What happens next

1. You save to a branch and open a pull request. The **Drop-ins** check runs within a minute or two. For The
   Pass it also runs the game's own writing build, so a missing `{when}` or a real brand name is caught.
2. Red: the comment on the pull request lists each problem and ends with a message to paste back to you.
3. Green: Will merges when he is ready.
4. After the merge, GitHub converts the photos, rebuilds `js/bank.js`, `dropins/manifest.json` and
   `dropins/WANTED.md`, commits them to `main` and publishes.

---

## 4. Ready-made prompts (for Will to paste)

Each prompt says exactly where to save. Grok prompts come in a set of four; paste them one after another in the
same Grok chat, waiting for each to finish. Gemini music is one song per prompt.

### ChatGPT: the missing wine bottles and dish photos

```text
You are adding art to my restaurant game Mise (GitHub repo woeman/mise). First read the guide at https://raw.githubusercontent.com/woeman/mise/main/AI-GUIDE.md and follow it exactly, including section 1, rule 7 (realistic, made-up names, no brands).
Open https://raw.githubusercontent.com/woeman/mise/main/dropins/WANTED.md. For every name under "Wine bottle photos", find the wine's name and style in the W("id","Name","Style",...) lines of https://raw.githubusercontent.com/woeman/mise/main/js/mise.js and make one realistic photo, 1024x2048: the bottle standing upright, label facing, filling the height, on a plain dark background, with the wine's exact name on a made-up label. For every name under "Dish and drink photos", find it in the D("id","Name",...) lines and make one realistic square photo, 1024x1024, of that plate or drink on the table in warm evening restaurant light.
Save them to the repo: branch chatgpt/menu-art-<today's date as yyyy-mm-dd> (create it from main), wines as incoming/wine-art/<name>.png and dishes as incoming/dish-art/<name>.png, using the exact names. Open a pull request into main titled "Menu art: <the names>". Don't touch any other file.
If you can't save to GitHub, give me all of them as one zip with the same paths.
At the end, list each file with its size and confirm none is empty.
```

### Gemini: photos into Drive

Gemini can't save to GitHub, and it can't save PNGs to Drive, so it puts the pictures in one Google Doc.

```text
Make realistic photos for my restaurant game Mise, set in two made-up Italian restaurants in Sydney. Not cartoons: real light, real plates and glass, like a good food photographer took them. No brands, signatures or watermarks.
The photos (file name: what to show):
1. <name>.png: <wine bottle, upright, label facing, on a plain dark background, the label reading the wine's name exactly; tall 1:2>
2. <name>.png: <one plate or drink on the restaurant's table, slightly above, warm evening light; square>
Save all of them in ONE Google Doc in my Drive, in a folder named "Mise drop-ins", titled "Mise photos <today's date>". One picture per page, and above each picture a small label line with its exact file name.
```

Afterwards Will (or ChatGPT, given the Doc) saves each picture under its label's name into `incoming/wine-art/` or
`incoming/dish-art/` on a `gemini/menu-art-<date>` branch.

### Gemini: one song (one per prompt)

Gemini makes one song per prompt and saves the MP3 to Drive. Describe the room and the time of day. Gemini has
turned away a prompt that said "wine bar", so leave out wine, bars and drinking.

```text
Make one instrumental song, about 3 minutes, for a restaurant game. Acoustic Italian trattoria music: <nylon guitar, mandolin and soft accordion over upright bass and brushed drums>. No singing, no lyrics. Mood: <a full, happy dining room on a Friday night, plates going out fast / the last tables lingering late at night as the room empties / the quiet hour before opening, linen being laid out>.
Save the MP3 to my Google Drive in a folder named "Mise drop-ins", file name mise-<mood>-<two or three words in lowercase with hyphens>.mp3, for example mise-busy-friday-crowd.mp3.
```

Afterwards Will uploads the MP3 to `music/dropins/<mood>/` (the mood from the table in section 2) on a
`gemini/music-<date>` branch and opens a pull request.

### Grok: The Pass (a set of four)

Paste these one at a time in the same Grok chat.

```text
Prompt 1 of 4. You are writing for The Pass, the weekly hospitality trade paper in my restaurant game Mise (GitHub repo woeman/mise). Read the guide at https://raw.githubusercontent.com/woeman/mise/main/AI-GUIDE.md, sections 1 and 2, and follow them exactly. Read https://raw.githubusercontent.com/woeman/mise/main/text/grok-bank/trade-magazine-1.json to match the style and avoid repeating a headline.
Write 4 new "rain" stories and 4 new "footy" stories in the format of "The Pass stories", as one JSON file.
Save it to branch grok/the-pass-<today's date yyyy-mm-dd>-a (create it from main) as text/dropins/the-pass/rain-footy-<today's date>.json. Don't touch any other file. Then open a pull request into main titled "The Pass: rain and footy stories".
If you can't save to GitHub, give me the file in one code block with its path above it.
At the end, confirm the JSON is valid, every body except "none" contains {when} exactly once, and no real restaurant, person or brand is named.
```

```text
Prompt 2 of 4. Same rules as prompt 1. Write 4 "critic" stories and 4 "tomato" stories. Save to branch grok/the-pass-<today's date>-b (from main) as text/dropins/the-pass/critic-tomato-<today's date>.json and open its own pull request titled "The Pass: critic and tomato stories".
```

```text
Prompt 3 of 4. Same rules as prompt 1. Write 4 "heat" stories and 4 "hols" stories. Save to branch grok/the-pass-<today's date>-c (from main) as text/dropins/the-pass/heat-hols-<today's date>.json and open its own pull request titled "The Pass: heatwave and holiday stories".
```

```text
Prompt 4 of 4. Same rules as prompt 1. Write 4 "fest" stories, 4 "none" stories (an ordinary week; no {when}) and 10 "around" notes. Save to branch grok/the-pass-<today's date>-d (from main) as text/dropins/the-pass/fest-quiet-<today's date>.json and open its own pull request titled "The Pass: festival, quiet weeks and notes".
```

### Auditing (any AI)

```text
Audit my restaurant game Mise (GitHub repo woeman/mise, live at https://woeman.github.io/mise/). Read https://raw.githubusercontent.com/woeman/mise/main/AI-GUIDE.md and https://raw.githubusercontent.com/woeman/mise/main/dropins/WANTED.md. Tell me what is still missing or thin, and the next three batches to ask for, each as a ready prompt that follows the guide. Don't change any files.
```

---

## 5. For Claude (code changes)

The folders, sizes and id lists live in `dropins/slots.json`; the check, the conversion and the wanted list are
`tools/dropins.mjs`; the game reads `dropins/manifest.json` through `dropins/dropins.js` (loaded first in
`index.html`); GitHub runs it all from `.github/workflows/dropins.yml`. Hooks: `dropArt` and `dishArt` in
`js/game.js` (a drop-in photo only fills a dish or wine with no art in `DISH_ART`, `BOTTLE_ART` or `WINE_ART`),
the `ALT` lists in `js/music.js`, and `scripts/build-bank.mjs`, which also reads `text/dropins/the-pass/`. The
build runs `npm run bank` after every merge, and the check runs it on The Pass files. To add a new kind of
drop-in, add a slot and, if the game doesn't already read the folder, wire it in.
