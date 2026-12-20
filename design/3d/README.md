# The 3D rank badges (2.43)

The five rank badges in `site/3d/` (`rank1.webp` GROM to `rank5.webp` LEGEND) are rendered here: a small ray-marched
studio (metal, lacquer, a sunset studio for the reflections) in `render.html`, run in headless Chromium by `drive.js`.

    node design/3d/drive.js design/3d/kit.json     # writes the PNGs next to drive.js

Then trim, square and save as WebP (192 px) into `site/3d/`. Change a colour or an angle in `kit.json` and render
again. A 3D artist can replace any of them with the same file name and size.

The colours follow the card frames: GROM and LOCAL in sea blues, CHARGER deep blue with sun yellow chevrons (#FFE14D),
SENDER the sunset, LEGEND foil. The chrome 8 and the XP coin of the first 2.43 test are gone: only the badges stayed.
