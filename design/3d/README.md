# The 3D kit (2.43)

The rank badges, the chrome 8 and the XP coin in `site/3d/` are rendered here: a small ray-marched studio (metal,
lacquer, a sunset studio for the reflections) in `render.html`, run in headless Chromium by `drive.js`.

    node design/3d/drive.js design/3d/kit.json     # writes the PNGs next to drive.js

Then trim, square and save as WebP into `site/3d/` (ranks 192 px, the 8 640 px, the coin 96 px). Change a colour or
an angle in `kit.json` and render again. A 3D artist can replace any of them with the same file name and size.
