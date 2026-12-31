# Pakistan 3D Atlas

Live site: https://pakistan3datlas.com/ (GitHub Pages, no build step)

| File | What it is |
| --- | --- |
| `index.html` | The 3D atlas |
| `traderoutes.html` | The 2D Trade Routes map |
| `data/traderoutes-geo.js` | Map shapes and route lines used by Trade Routes |
| `assets/site.css`, `assets/site.js` | Shared header, side panel, notes, search, layers and theme menu for both pages |
| `assets/themes.css` | The twelve themes. Each one sets the lettering, shapes, panel and map drawing style as well as the colours |
| `assets/fonts/` | The lettering used by the themes, all under the SIL Open Font License. Browsers download only what the current theme needs |
| `vendor/three.min.js` | Three.js r128 (MIT), the 3D library used by the atlas |
| `app/` | The Android and iOS app, which packs this site. See `app/README.md` |
| `privacy.html` | Privacy policy, needed by the app stores |
| `tools/` | Script that rebuilds the Trade Routes data. Not needed to run the site |

`tools/approved-geometry.json` holds the approved provinces, Kashmir and Line of Control shapes. Do not edit it.

Map data: Natural Earth 1:10m (public domain); motorways, N-10 and the QTTA road north of Kashgar © OpenStreetMap contributors (ODbL); the Trans-Afghan railway, CASA-1000 and TAPI join places named in the project documents (listed in `tools/build_traderoutes_data.py`) and are not surveyed lines; province boundaries from geoBoundaries PAK ADM1 (CC BY 4.0).
