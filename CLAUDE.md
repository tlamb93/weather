# Truecast: project notes for Claude

Truecast is a free weather web app. It blends 7 global forecast models, plus the National Weather Service in the US, into one weighted forecast. It also explains what the numbers mean. The owner uses it as an iPhone home-screen app.

- **Live:** https://tlamb93.github.io/weather/ (GitHub Pages, served from `main`; a push goes live in about a minute)
- **Features:** see `README.md`. Keep its feature list up to date when something is added or changed.

## About the owner and how to work with them

- They love weather data, creative charts and learning what values mean. They want things polished and easy to take in, with quick-glance information at the top.
- **Writing style for all text in the app and in replies:**
  - Short but descriptive, in plain words, never hype.
  - Name the plain word first and the technical term second (say "forecast runs", not "ensemble").
- They often ask for a numbered list of ideas, then say which numbers to do ("Do 1–3", "Fix all"). Number every suggestion.
- When reporting back, list what changed for each item. Say honestly what couldn't be verified; for example, the real radar images can't be loaded from the cloud sandbox.
- Bump the version and push after each round of changes, then give them the link.
- The footer credit "Created by Tony Lamb · © 2026 Tony Lamb. All rights reserved." was requested by the owner. Keep it.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app: styles, HTML and one script. There is no build step and nothing to install. |
| `sw.js` | Service worker. It fetches the app network-first (cached copy when offline) and serves the libraries and fonts from cache. Forecast data is never cached here: the page saves its own copy. |
| `manifest.json`, `icons/` | Home-screen app name ("Truecast") and icons. |
| `tests/` | Playwright browser tests with every API mocked (see Testing). |

## Data sources (all free; only the radar's base map has a key)

- **Open-Meteo:**
  - Multi-model forecast (ECMWF IFS, UKMO, ICON, Météo-France, GFS, GEM, JMA).
  - Ensemble API (ECMWF, GFS and ICON members).
  - Previous-runs API (forecast drift and the report card).
  - Archive / ERA5: normals and records from 1940, the last year, and recent truth for scoring.
  - Air quality, marine, geocoding, and 15-minute nowcast (`minutely_15`).
- **NWS api.weather.gov:** gridpoint forecast and active alerts (US only).
- **Radar (bottom of the Now tab):**
  - US: NOAA NEXRAD tiles from the Iowa Environmental Mesonet (`mesonet.agron.iastate.edu/cache/tile.py/1.0.0/nexrad-n0q-900913{-mXXm}/…`), 11 frames, 5 minutes apart.
  - Elsewhere: RainViewer (`api.rainviewer.com/public/weather-maps.json`, max native zoom 7).
  - Base map: CARTO light/dark tiles with `?key=` (`CARTO_KEY`, the owner's own key; public by nature, so it is limited to `tlamb93.github.io`: other sites, local copies and requests with no referrer get a 403). Map library: Leaflet 1.9.4, lazy-loaded from cdnjs only when the radar section is visible and open.
- **Visitor count:** GoatCounter (`tlamb93.goatcounter.com`, the owner's account), one async script at the end of `index.html`. It must never receive a place: the path and title are fixed in `data-goatcounter-settings`, and nothing in the app calls it. The script also sends `location.search`, so never put a place in the page's query string. The version is pinned with an integrity hash; to update it, copy both from GoatCounter's docs. If what it collects changes, update the wording in the first-visit note `#hello`, the tour (step 2), Settings and `README.md`.
- **Climate fetch:** the 86-year climate record is 86 small archive requests, one per year, for 5 weeks around today. It is deliberately not one big request: Open-Meteo counts long ranges as many calls against its free limit. It runs after everything else and is cached in localStorage per place and per half-month.

## How the code is organised (inside `index.html`)

- **The script:** one `<script>` holding a single `{ … }` block. Top-level names are block-scoped, so `state`, `P` and so on are **not** on `window`; tests that need them inject a hook into a copy of the page.
  - Watch for name clashes: `RAD` is degrees→radians, and `inUS` is the alerts check. The radar code uses `RDR` and `radUS`.
- **`state`:** current place, `state.d` (the built forecast: `hours`, `days`, `avail` models, `hasNws`, `raw`), `state.x` (extras loaded after the main forecast: nowcast, alerts, ensemble, climate, scores, drift and so on), and `state.u` (units).
- **Units:** `state.u={t,w,r,c,d}`, saved as `wx-u`. Presets are `U_US` and `U_M`. Use the helpers `uF() uMph() uIn() u12() uMi()` and formatters such as `tf()`, `spd()` and `pr()`. Never hard-code °F/°C.
- **Preferences:** `P`, saved as `wx-prefs`:
  - `mode` ('simple' or 'full'), `ints` (interests), `theme`, `calm` (reduced motion), `order`, `hide`.
  - `open` (sections that are expanded; everything else starts folded) and `tab`.
  - `hrv`, `rwip`, `rnow` and `bnow` are one-time migration flags.
- **Section registry:**
  - `SECS` entries are `[id, name, simpleFlag, interestTag, description]`.
  - `TAB` maps a section id to its tab (now, week, explore or history). `SHORT` holds the jump-chip label and `PREV` the preview shown while folded.
  - Each section's title icon is a CSS `--ico` data-URI rule on `#<id>`.
  - Layout runs through `secOrder()`, `applyLayout()`, `setTab()`, `renderJump()` and `spy()`.
- **Adding a section:**
  1. Add a `<section id="xband" class="band">` with `.wrap>h2`.
  2. Add its `SECS`, `TAB`, `SHORT` and `PREV` entries and a `--ico` rule.
  3. Write a `renderX()` and add it to the `rest` list in `render()`.
  4. If it can be empty, have the renderer set `el.hidden`.
- **`render()`:** draws the top of the Now tab synchronously, then the rest in slices of about 10 ms with `setTimeout` (cancelled by a newer render). Each renderer runs inside try/catch, so one failure can't blank the page.
- **`loadExtras(p)`:** loads every extra in parallel and calls `render()` again. The climate record is fetched afterwards and triggers one more render when it arrives.
- **localStorage keys:** all start with `wx-` (`wx-place`, `wx-saved`, `wx-prefs`, `wx-u`, `wx-onb`, `wx-last` for the offline copy, `wx-learned` (an explainer has been opened, so the hero hint stays hidden), and per-place caches `wx-clim2-`, `wx-lclim2-`, `wx-year2-`, `wx-score2-`, `wx-garden-` and `wx-snap-`). A clean-up at start-up removes stale climate periods and per-place caches older than 30 days. `wx-units` is the old single-units key, read once for migration.
- **Other pieces:**
  - Settings sheet `#setx` and onboarding `#onb`.
  - Setup share link `#setup=<base64url>`.
  - Pull to refresh `#ptr`, `toast()`, and the StandBy view `#glance`.
  - Effects preview with `?fx=rain|frost|heat`.

## Version and release

- **Version:** shown in two places in `index.html`: the footer ("Version 1.42 · Updated <date>") and the Settings text ("Truecast · Version 1.42"). Bump both, by 0.01 per round of changes.
- **Commit and push:** commit to `main` and push. GitHub Pages deploys it.

## Testing (`tests/`)

All tests load `index.html` from disk in headless Chromium, with every weather and radar request mocked by `tests/mocks.js` (New York, a rainy spell, some snow and a winter weather advisory). Screenshots go to `tests/out/`, which is git-ignored.

```
cd tests
npm install leaflet@1.9.4      # the mocks serve Leaflet from node_modules
node smoke.js                  # every section, desktop and phone, screenshots; pass = "scrollW 390", no ERR
node tapthrough.js             # clicks every button in all 4 tabs; pass = "errors 0" and "pageerrors total 0"
node chartpin.js               # the 72-hour line stays put and the arrows move it; pass = "chartpin ok"
node sections.js               # removed sections stay gone, Behind the forecast is last on Now; pass = "sections ok"
node fx.js rain                # also frost, heat; pass = "ok anim fx-<name>"
node learn.js                  # explainers open from the hero, previews and all 10 tiles, and show the full scale; pass = "learn ok"
node rain.js                   # the amount beside a chance comes from the wet runs only, in inches and mm; pass = "rain ok"
node radar.js                  # radar loads with the key, and says so with Try again when a part fails; pass = "radar ok"
node count.js                  # the visitor count sends no place, and the app works when it is blocked; pass = "count ok"
node intro.js                  # the app always opens on the forecast; the tour opens only when asked for; pass = "intro ok"
node offline.js                # pass = "Offline · showing the forecast from …"
```

- In Claude's cloud sandbox, Playwright and Chromium are already installed. `npm install leaflet@1.9.4` inside `tests/` also pulls in a newer Playwright that can't find the browser; delete `node_modules/playwright` and `node_modules/playwright-core` afterwards.
- The mocks set `wx-onb`, so the first-visit note stays hidden. They also open every section and show off-tab sections so screenshots work.
- `offline.js` misses about one run in three because headless Chromium sometimes drops `file://` storage on reload. The old version does the same. It's the test browser, not the app.
- The real radar, NWS, CARTO and GoatCounter hosts can't be reached from the sandbox. Real radar loading must be checked on the owner's phone.
- Look at the screenshots, not just the pass lines. Most bugs found so far were visual: overlapping labels, text wrapping, contrast.

## History of changes (newest last)

- **Core:** consensus from 7 models plus the NWS, with accuracy weights tuned per place from the report card. Then come the hero with the live sky, the 72-hour chart, the 7-day outlook, moon and sun, saved places and the pressure-systems map.
- **Passes A–H (major feature rounds):**
  - A: Should I, Plan an outing, Commute, Report card.
  - B: pollen, coast and tides, snow day, garden, air-quality forecast.
  - C: planets and sky events, history, climate trend.
  - D: rain, frost and heat effects, the sky scrubber, tilt, StandBy, offline.
  - E: explainers (dew point, learn sheet, scales, why today, cloud guide, confidence).
  - F: climate stripes, spiral, calendar heatmap, spaghetti plot, wind rose.
  - G: comfort map, barograph, rain skyline, daylight hourglass, cross-section.
  - H: climate persona, twin cities, records watch, streaks, season scorecard.
- **Pass I:** renamed to **Truecast**. Added Simple/Enthusiast modes, show/hide/reorder sections, onboarding, activities, the settings sheet, skeletons and pull to refresh.
- **Earlier radar:** a RainViewer radar was removed at the owner's request ("it doesn't load correctly"). The likely cause was Leaflet starting inside a hidden container.
- **1.28–1.30:** every section folded by default with smart previews, Hour by hour, the four bottom tabs and quick-jump chips.
- **1.31 (Pass M):**
  - Easier to read: alerts merged into Heads up with a slim pill in the hero, the ribbon moved into Hour by hour, quiet sections hide, a compact hero trust line, the top 6 Should I answers plus "All N", plain labels, bigger titles with icons, the Simple/All switch in the jump bar, per-tab scroll memory, contrast and tap sizes.
  - New Doppler radar at the bottom of Now: NEXRAD/RainViewer, lazy init, tap the map to pan.
- **1.32 (Pass N, clean-up):**
  - Speed: progressive render, climate fetch no longer blocks other data, radar shows its newest frame first, storage pruning.
  - Charts: label collision fixes (comfort map, wind map, rain skyline, 72-hour chart).
  - Text: city and region split, GDD in user units, the hourly summary agrees with the nowcast, grouped "since you last checked", one "No good window" line, a single snow total, alert headline de-duplicated, plain wording.
  - Bigger tap areas, a daytime scrim behind the hero text, dead code removed.
- **1.33:** the 72-hour chart's line stays where it is tapped (`state.pin`, stored as a time), with one-hour arrows and a Clear button. Test: `node chartpin.js`.
- **1.34:** under 700 px wide, the 72-hour chart folds into three stacked 24-hour rows (`drawFolded()`, sizes in `FR`) with a shared temperature scale and a separate lane for rain chance and humidity. Wider screens keep the single chart (`drawWide()`).
- **1.35:** explainers are easier to reach: `lk(key, html)` makes any value tappable (hero feels like and agreement, folded Conditions preview), a one-time hint in the hero, a one-line meaning in every tile, new visibility detail, daylight and moon explainers. The Moon tile comes first in Conditions. "See the full scale" opens inside the sheet (`scaleTable()`), so it works in every tab and view. The text no longer claims the blend beats every single model. Test: `node learn.js`.
- **1.36:** Doppler radar moved out of Now at the owner's request, into a folded "being tested" section that `secOrder()` always puts last in Explore; hidden in Simple. The CARTO base map now sends the owner's key. `radarMsg(text, part)` shows a plain message with Try again (`radarRetry()`) when the map, the rain images or the library fail. Test: `node radar.js`.
- **1.37:** the owner checked the radar on their iPhone and it works, so it is back at the bottom of Now (folded, in both views) without the "being tested" label.
- **1.38:** from a user's feedback. Tapping the agreement line in the hero now also shows today's high by source and four plain questions about weather models (`modelsNow()`, `modelQA()`, also under the `models` explainer). Every chance of rain now comes with the amount if it does rain: `ifWet(t0,t1,min)` takes the median of the wet forecast runs only (1 mm a day or 0.1 mm an hour counts as wet), never the average with the dry runs. `outcomeHTML()` draws today's dry, light, moderate and heavy odds. Snow amounts are melted water and say so. Test: `node rain.js`.
- **1.39:** visitor count with GoatCounter at the owner's request: no cookies, no places sent. The intro no longer says "nothing is stored on a server"; it and Settings say what is counted. Test: `node count.js`.
- **1.40:** the intro shows once per device. It is marked as seen (`wx-onb`) when it opens, not only on Done, choices are saved as they are tapped, and every step has Skip. A browser that forgets its storage (private tabs, some in-app browsers) will still show it. Test: `node intro.js`.
- **1.41:** the owner doesn't want to skip anything, so the intro never opens by itself, even in a browser that forgets its storage. Every visit goes to the forecast. A first visit adds a small note under the hero (`#hello`) that offers the tour (`#onb`), which is also in Settings as Take the tour. Don't bring back a full-screen intro at start-up. Test: `node intro.js`.
- **1.42:** at the owner's request, removed Should I, Best times, Plan an outing, Commute and Your places side by side (saved places and their chips stay). Don't bring them back. Interests now only cover the ones that bring in a section. Behind the forecast is the very last thing on Now, in both views. The 72-hour graph takes taps on a plain layer (`#charthit`) when the finger lifts and ignores the made-up mouse moves phones send around a tap, which could draw the line and take it away. On phones the picked hour and its values (`#cbar`) stick under the section chips. Tests: `node chartpin.js`, `node sections.js`.
