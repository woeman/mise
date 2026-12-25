# Props for the 3D cameras

`props.glb` holds 20 kitchen props, placed by `js/props3d.js`. If it can't load, the counters stay bare and everything else still works.

- **Licence: CC0 1.0.** All from [Poly Haven](https://polyhaven.com/models/food-kitchen): lemon, yellow onion, apple, lime, pomegranate, bread buns, cutting board, two wooden bowls, wooden spoon, crate, brass pan, two brass pots, enamel pot, jug, metal jug, ceramic vase, carrot cake, strawberry chocolate cake.
- **`kitchen.glb`** (0.36 MB, same licence and source) holds 12 more for the kitchens and cellars: wine barrel, crate, oil tin, bucket, fire extinguisher, croissant, lantern, plastic crate, sweet potato, ginger, basket, brass goblets. Placed by `js/detail-kitchens.js` and `js/detail-cellar.js`; built with the same steps plus `--kitchen`.
- **Size:** 120 to about 900 triangles each, one shared 1280 x 1024 colour sheet and a half-size roughness and metal sheet; under 0.4 MB in all.
- **Not from here:** plates of food use ChatGPT's photos in `art/3d/web/`; bottles, glasses, cutlery and napkins are drawn in code.
- **Rebuild:** `node scripts/build-props.mjs --list` prints the model ids. Download each one's 1k glTF (with its textures) from Poly Haven into `<dir>/<id>/<id>.gltf`, then:

```bash
mkdir -p /tmp/gltf && (cd /tmp/gltf && npm init -y && npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp)
NODE_PATH=/tmp/gltf/node_modules node scripts/build-props.mjs <dir>
```

![Before and after](before-after.jpg)
