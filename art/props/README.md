# Props for the 3D cameras

`props.glb` holds 20 kitchen props, placed by `js/props3d.js`. If it can't load, the counters stay bare and everything else still works.

- **Licence: CC0 1.0.** All from [Poly Haven](https://polyhaven.com/models/food-kitchen): lemon, yellow onion, apple, lime, pomegranate, bread buns, cutting board, two wooden bowls, wooden spoon, crate, brass pan, two brass pots, enamel pot, jug, metal jug, ceramic vase, carrot cake, strawberry chocolate cake.
- **`kitchen.glb`** (0.36 MB, same licence and source) holds 12 more for the kitchens and cellars: wine barrel, crate, oil tin, bucket, fire extinguisher, croissant, lantern, plastic crate, sweet potato, ginger, basket, brass goblets. Placed by `js/detail-kitchens.js` and `js/detail-cellar.js`; built with the same steps plus `kitchen`.
- **Size:** 120 to about 900 triangles each, one shared 1280 x 1024 colour sheet and a half-size roughness and metal sheet; under 0.4 MB in all.
- **Not from here:** plates of food use ChatGPT's photos in `art/3d/web/`; bottles, glasses, cutlery and napkins are drawn in code.
- **Rebuild:** `node scripts/build-props.mjs --list` prints the model ids. Download each one's 1k glTF (with its textures) from Poly Haven into `<dir>/<id>/<id>.gltf`, then:

```bash
mkdir -p /tmp/gltf && (cd /tmp/gltf && npm init -y && npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp)
NODE_PATH=/tmp/gltf/node_modules node scripts/build-props.mjs <dir>
```

![Before and after](before-after.jpg)


## Il Margine's furniture

`margine.glb` holds 15 pieces placed by `js/detail-margine.js`: a tufted dining chair (its leather recoloured as burgundy velvet), settee, armchair, commode, console, tall side table, longcase clock, mantel clock, arched mirror (its glass darkened), picture frame, marble bust, horse, and three vases. All from [Poly Haven](https://polyhaven.com/models), CC0 1.0, 220 to about 1,900 triangles each, 0.4 MB in all. It loads the first time Il Margine is shown.

Rebuild it like the props above, with `margine` at the end: `node scripts/build-props.mjs --list margine`, then `node scripts/build-props.mjs <dir> margine`.

![Il Margine before and after](margine-before-after.jpg)
