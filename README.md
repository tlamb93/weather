# Consensus weather

A weather app that combines 7 global forecast models (ECMWF, UK Met Office, DWD ICON, Météo-France, NOAA GFS, Environment Canada GEM, JMA) and, in the US, the National Weather Service forecast into one weighted consensus. It shows how much the models agree, so you can see how confident the forecast is.

**Live app:** https://tlamb93.github.io/weather/

On iPhone, open the link in Safari, tap Share, then **Add to Home Screen**.

## How it works
- A plain static site (`index.html`) with no build step and no API keys.
- Forecast data comes from [Open-Meteo](https://open-meteo.com/) (CC BY 4.0) and [api.weather.gov](https://www.weather.gov/documentation/services-web-api).
- Each model is weighted by a heuristic drawn from published verification rankings. The spread between models sets the confidence rating.
- The chance of precipitation is the weighted share of models that predict it, blended with the NWS probability where available.

## Run locally
Serve the folder with any static server, for example `npx serve .`, and open the printed address.
