# Pakistan 3D Atlas

Live site: https://pakistan3datlas.com/ (GitHub Pages, no build step)

| File | What it is |
| --- | --- |
| `index.html` | The 3D atlas |
| `traderoutes.html` | The 2D Trade Routes map |
| `data/traderoutes-geo.js` | Map shapes and route lines used by Trade Routes |
| `assets/site.css`, `assets/site.js` | Shared header, side panel, notes, search, layers and theme menu for both pages |
| `assets/themes.css` | The eight themes. Each one sets the page and map colours together |
| `assets/fonts/` | Public Sans, Source Serif 4 and Noto Nastaliq Urdu (SIL Open Font License) |
| `vendor/three.min.js` | Three.js r128 (MIT), the 3D library used by the atlas |
| `tools/` | Script that rebuilds the Trade Routes data. Not needed to run the site |

`tools/approved-geometry.json` holds the approved provinces, Kashmir and Line of Control shapes. Do not edit it.

Map data: Natural Earth 1:10m (public domain); motorways and N-10 © OpenStreetMap contributors (ODbL); province boundaries from geoBoundaries PAK ADM1 (CC BY 4.0).
