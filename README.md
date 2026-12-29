# Hyperrealistic 3D Flappy Bird
A photo-style 3D flapping game. Open `dist/index.html`; it works offline.

- `node build.mjs` builds the `dist` folder: `index.html` (small page), `game.js` (the game) and everything in `src/public` (icons, share picture, robots.txt, sitemap.xml). Keep the files in `dist` together. The site address is written in `src/index.html`, `robots.txt` and `sitemap.xml`; change it there if the address changes
- `art/plants.py`, `art/tiles.py`: Blender scripts that make the leaves, flowers, stones and ground (`Blender -b --python art/plants.py`), then `sh art/pack.sh`; `SET=jungle RES=2048` makes the jungle leaves
- `src/lib.js` river path, terrain height, light · `land.js` ground, rocks, mountains, sky · `flora.js` trees, flowers and cliff plants · `falls.js` waterfalls, mist and rainbow · `rapids.js` white water and boulders · `bird.js` · `pipes.js` · `film.js` water, light shafts, motion blur, colour · `sfx.js` sound · `main.js` game rules and camera

One lap of the river: forest, deep jungle, rocky canyon with two stone arches, great falls, forest, rapids, mountain lake, forest again. The first screen lets you start in any of them.

## Animals and leaves
- `art/fauna.mjs` sculpts each animal, `art/fauna.py` (Blender) grooms it hair by hair, feather by feather or scale by scale and bakes that onto the game model. `art/fauna.sh fox` redoes one animal, `art/fauna.sh` all of them.
- `src/animals.js`: fur, bones, behaviour, flocks, fish and where everything lives.
- `src/leaves.js`: real 3D leaves on trees and bushes near the camera. Their shapes come from `DUMP=1` with `art/plants.py`.
