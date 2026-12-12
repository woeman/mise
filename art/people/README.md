# People for the 3D cameras

Twenty-two people (16 diners, two waiters for Trattoria Pronto, two front-of-house for Il Margine, two chefs), one GLB each, loaded by `js/room3d.js`. Until they load, or if they can't, the room keeps its drawn figures.

- **Licence: CC0 1.0.** Built from MakeHuman's data (base mesh, morph targets, skeleton, skins, eyes, brows), released CC0 by Data Collection AB, Joel Palmius and Jonas Hauquier, plus clothes and hair from MakeHuman community asset packs that are also CC0 (Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront, wdg). The copy used is the npm package `ara3d-data`; its `assets/LICENSE.txt` lists the sources. No motion capture is used: the game poses people in code.
- **Size:** about 2,000 to 3,500 vertices, one skinned mesh, one 512 px WebP atlas and 13 bones each; 3.5 MB for all 22.
- **Rebuild:** edit `scripts/people.json` (who they are and what they wear), then

```bash
mkdir -p /tmp/ara && (cd /tmp/ara && npm pack ara3d-data && tar xzf ara3d-data-*.tgz)
mkdir -p /tmp/meshopt && (cd /tmp/meshopt && npm i meshoptimizer@0.22)
MESHOPT=/tmp/meshopt python3 scripts/build-people.py /tmp/ara/package/assets
```

The script needs Python with numpy and Pillow, and Node for the mesh simplifier (`scripts/simplify.mjs`). It runs none of ara3d-data's code; it only reads the data.

![Before and after](before-after.jpg)
