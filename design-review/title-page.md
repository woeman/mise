# Mise · First-screen review

I reviewed the [live title page](https://woeman.github.io/mise/) in a browser at 390 × 844 and 1440 × 900 CSS pixels. The phone check used a resized viewport. Both mockups show the same two open venues and $103k net worth I saw during the review.

**Keep the gold Watch service button.** Give it one clear job, put the title where it can always be read and show what the player manages.

## Five findings

1. **The kitchen sets the scene, but the light fights the title.** At both widths, pale letters land on illuminated white tiles. As the camera moves, pendant cords cross the wordmark and the italic line almost disappears. Keep the warmth of the pass. Place the type against a consistently dark area and let the light fall on the chef and plate.
2. **The name is distinctive. The player's role is less clear.** The high-contrast serif suits the restaurant. The line above it repeats the two venue names shown below, while “Two restaurants. One tap to look in.” describes a gesture. Replace both lines with “Run two Italian restaurants.” Keep net worth visible as a clue to the business side.
3. **One camera view looks like two choices.** The 56 px gold Watch Service button is easy to find and reach. The red dot and separate CCTV label suggest another mode, yet both links go to `#sam-cams`. Keep a single gold action with a directional arrow. Use the space saved for the two venue links.
4. **The phone layout fits, but the shortcuts look like indicators.** At 390 px, each venue gets a 160 × 57 px tile with a 15 px name and 12 px status. The green dots convey availability, but there is little hint the tiles open individual restaurants. Give each a full-width 66 px row, a 23 px serif name, 14 px status text and a chevron. Retain the words alongside the colour.
5. **Desktop has space for a stronger composition.** At 1440 px, the 420 px panel sits at the bottom centre, separated from the subtitle by about 210 px. The title, lamps, chefs and controls all occupy the same central strip. Group the title and actions on the left and let a single photographic moment fill the right.

## Proposed first screen

| [Phone · 390 × 844](title-phone.png) | [Desktop · 1440 × 900](title-desktop.png) |
| --- | --- |
| <img src="title-phone.png" width="220" alt="Phone title above the chef, followed by Watch service and two venue rows"> | <img src="title-desktop.png" width="600" alt="Desktop title and actions on the left with a chef plating pasta on the right"> |

The mockups use an original kitchen photograph. The gold diamond above the i echoes Mise’s app icon. Use Didot or a similar display serif for the wordmark, Baskerville for restaurant names and a neutral sans serif for controls. Keep the warm ivory lettering, champagne button and muted green status dots.

- **Phone** — Keep 22 px side insets and a 58 px main button. Crop around the face, hands and pasta. On shorter screens reduce the photo height first, allow scrolling if needed and preserve the bottom safe area.
- **Desktop** — At 1440 px the action column begins 110 px from the left and spans 422 px. Keep this column within the shadow of the doorway. If the camera moves, hold the text and dark gradient still.
- **Behaviour** — Keep Watch service linked to `#sam-cams`, Il Margine to `#sam-fine` and Trattoria Pronto to `#sam-pizza`. Make each full row clickable. Bind net worth, venue availability and the music toggle to game state. Give the 44 px music control an accessible on/off label and all links visible keyboard focus.
