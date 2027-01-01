# Pakistan 3D Atlas app (Android and iOS)

One [Capacitor](https://capacitorjs.com) project that packs the website in the folder above, so the app works offline. The website stays the single source: change the site as usual, then rebuild the app.

| Path | What it is |
| --- | --- |
| `scripts/build-www.mjs` | Copies the site into `www/`, adds `src/shell.js`, speeds up the 3D map's start, and swaps the chai link for the privacy page |
| `src/shell.js` | App-only behaviour: keeps both maps open so switching is instant, status bar colours, and the back button |
| `android/`, `ios/` | The two native projects |
| `scripts/make-icons.py` | Redraws the icons from `tools/approved-geometry.json` |
| `store/` | Pictures for the store listing |

Build for Android (Node 24, Java 21, Android SDK 37):

    npm ci && npm run sync
    cd android && ./gradlew assembleRelease bundleRelease

Or let GitHub build it: **Actions**, **Build the Android app**, **Run workflow**. The files appear under Artifacts on the run's page for 14 days. It makes a signed app only if the repository secrets `ATLAS_KEY` (the `.p12` file as base64 text) and `ATLAS_KEY_SETTINGS` (the contents of `keystore.properties`) are saved, and a test app otherwise.

Raise `versionCode` and `versionName` in `android/app/build.gradle` for every upload. Without `android/keystore.properties` the result is unsigned. The signing key must never be committed: this repository is public.

For iOS, run the same first line and open `ios/App/App.xcodeproj` in Xcode 26 or later on a Mac. `.github/workflows/app.yml` checks that both apps build.
