# Il Margine's views

Gemini's photographs of what guests see through Il Margine's glass wall (Dec 12). The full-size JPEGs (1999 x 1125, as Gemini made them) sit here; `web/` holds the copies the game loads: 1600 x 900 for the 3D backdrop and 320 x 180 thumbnails for the Decor tab.

| File | What it shows | Used for |
|---|---|---|
| `harbour-golden-hour.jpg` | The harbour at golden hour: boats, a stone pier and a lighthouse | The default view by day and at dusk |
| `harbour-night.jpg` | The same harbour at night, lights on the water | The default view after dark (from 7:45 pm, Sydney time) |
| `cliffs-sunset.jpg` | Coastal cliffs and sea at sunset | "Cliffs" on the Decor tab |
| `vineyard-dusk.jpg` | Vineyard hills at dusk, cypress lines | "Vineyard" on the Decor tab |
| `old-town-rain.jpg` | A stone lane after rain, warm shop lights | "Old town" on the Decor tab |
| `city-terrace-winter.jpg` | A lit terrace over a city on a winter evening | "City terrace" on the Decor tab |

`js/room3d.js` (`VIEW_SETS`, `showView`) draws the chosen photo onto a curved backdrop beyond the glass at its own 16:9 shape, with its horizon a little below the painted shore line (so the high cameras see the town and waterline through the glass), and fills past its edges with mirrored, softened strips. Until a photo loads, or if it fails, the painted harbour shows instead. The choice is saved in `st.m.view`; it is scenery only and touches neither ambience nor the books.
