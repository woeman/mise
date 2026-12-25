# People for the 3D cameras

Forty-five people, one GLB each, loaded by `js/people3d.js`: fourteen diners for Trattoria Pronto (`p-`), fourteen for Il Margine (`m-`), four waiters, a barman, a pizza chef and two cooks for Pronto, and three front-of-house, a bartender, a pianist and three chefs for Il Margine, plus Blake. Each visit loads ten of a restaurant's fourteen diners, and the game changes the colour of tops and hair, so a full room rarely repeats itself. Until they load, or if they can't, the room keeps its drawn figures.

- **Licence: CC0 1.0.** Built from MakeHuman's data (base mesh, morph targets, skeleton, skins, eyes, brows), released CC0 by Data Collection AB, Joel Palmius and Jonas Hauquier, plus clothes and hair from MakeHuman community asset packs that are also CC0 (Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront, wdg). The copy used is the npm package `ara3d-data`; its `assets/LICENSE.txt` lists the sources. No motion capture is used: the game poses people in code.
- **Size:** about 130 KB each and 6 MB for all 45, compressed with meshopt; a visit downloads about 21 of them (2.7 MB). Each has 15 bones, one 512 px WebP sheet and three weights of mesh: about 5,500 triangles close up, 2,400 at middle distance and 1,000 in the wide cameras.
- **Rebuild:** edit `scripts/people.json` (who they are and what they wear), then

```bash
mkdir -p /tmp/ara && (cd /tmp/ara && npm pack ara3d-data && tar xzf ara3d-data-*.tgz)
mkdir -p /tmp/meshopt && (cd /tmp/meshopt && npm i meshoptimizer@0.22)
mkdir -p /tmp/gt && (cd /tmp/gt && npm i @gltf-transform/cli)
MESHOPT=/tmp/meshopt PEOPLE_OUT=/tmp/people python3 scripts/build-people.py /tmp/ara/package/assets   # add ids to build only some
for f in /tmp/people/*.glb; do /tmp/gt/node_modules/.bin/gltf-transform meshopt "$f" "art/people/$(basename "$f")" --level high; done
```

The script needs Python with numpy and Pillow, and Node for the mesh simplifier (`scripts/simplify.mjs`). It runs none of ara3d-data's code; it only reads the data.

![Before and after](before-after.jpg)
