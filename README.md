# Consensus weather

A weather app that combines 7 global forecast models (ECMWF, UK Met Office, DWD ICON, Météo-France, NOAA GFS, Environment Canada GEM, JMA) and, in the US, the National Weather Service forecast into one weighted consensus. It shows how much the models agree, so you can see how confident the forecast is.

**Live app:** https://tlamb93.github.io/weather/

On iPhone, open the link in Safari, tap Share, then **Add to Home Screen**.

## Features
- Consensus forecast and a model-by-model comparison.
- **72-hour chart:** temperature, dew point, humidity and chance of precipitation on one graph.
- **7-day outlook:** tap a day for full detail (highs, lows, feels-like, precipitation timing, wind, gusts, humidity, dew point, cloud, UV, daylight), with ranges from the four most accurate sources.
- **Live radar:** the last two hours of rain and snow, animated ([RainViewer](https://www.rainviewer.com/)) over a CARTO / OpenStreetMap base map.
- **Moon:** current phase with percentage lit, moonrise and moonset with compass bearings, countdowns to the next new, first-quarter, full and last-quarter moons, the phase on each day of the 7-day outlook, and a cloud-based forecast of how easy the moon will be to see tonight, hour by hour.
- **Sun and daylight:** sunrise and sunset times and compass bearings, whether days are getting longer or shorter, and a countdown to the longest and shortest days.
- **What it feels like:** a plain-English description of the conditions and what to wear, for right now and for tomorrow morning, afternoon and night.
- **Pressure** in hPa against the 1013 hPa average, with a rising/falling arrow and the 3-hour change.
- **Wind and pressure systems:** a live sea-level pressure map about 1,800 km across, built from a 7x7 grid of points. It shows where the highs and lows are, where they'll be in 24 hours, and how they're steering the wind.
- **Live sky:** the hero background shows the sun and moon where they really are, plus twilight colours, stars, drifting clouds, and rain, snow, lightning or fog to match the current conditions.
- **Day ribbon:** the next 24 hours as a strip of daylight colour, with icons, temperatures, sunrise and sunset, and the golden and blue hours.
- **Wind flow:** moving streaks on the pressure map trace the wind field.
- **Saved places:** star a place to save it. Switch between places with the chips under the search bar, or by swiping the top of the screen. A side-by-side view compares the 7-day forecast for every saved place and picks the most comfortable place for each day.
- **Design:** frosted-glass cards over a background that follows the live sky, a real dark mode, a temperature colour scale used throughout, animated line-art icons, and rolling hills along the bottom of the hero that pick up snow or a wet sheen.
- **Conditions tiles:** gauges for wind (compass), pressure, humidity, UV, air quality, rain, visibility, sun and moon. Tap a tile for more detail.
- **Week at a glance:** a temperature wave across 7 days with rain bars and the normal high. Tap a day for its full detail.
- **Sticky header** with the place and current temperature as you scroll, and a "Behind the forecast" drawer for model comparisons and the method.

## How it works
- A plain static site (`index.html`) with no build step and no API keys.
- Forecast data comes from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) and [api.weather.gov](https://www.weather.gov/documentation/services-web-api).
- Each model is weighted by a heuristic drawn from published verification rankings. The spread between models sets the confidence rating.
- The chance of precipitation is the weighted share of models that predict it, blended with the NWS probability where available.

## Run locally
Serve the folder with any static server, for example `npx serve .`, and open the printed address.
