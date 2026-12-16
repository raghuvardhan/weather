# Weather

A fast, single-page weather dashboard built with Angular 17 and the free OpenWeather APIs.

**Live:** https://raghuvardhan.github.io/weather/

## Features

- Search any city with as-you-type suggestions (keyboard friendly), or use your current location
- Current conditions with feels-like temperature, high and low
- Next 24 hours as a temperature curve with chance of rain
- 5-day forecast with temperature range bars
- Wind, humidity, sunrise and sunset, pressure and visibility
- Air quality index with PM2.5, PM10, O₃ and NO₂
- Interactive map with rain, cloud and temperature layers (Leaflet, loaded on demand)
- °C / °F toggle, recent places and units remembered between visits
- Background tint follows the sky at the selected place, including night
- Responsive layout, accessible labels, and respect for reduced-motion settings

## How it works

All data comes from four free OpenWeather endpoints:

| Data | Endpoint |
| --- | --- |
| City search and reverse lookup | `geo/1.0/direct`, `geo/1.0/reverse` |
| Current conditions | `data/2.5/weather` |
| Hourly and daily forecast | `data/2.5/forecast` (3-hour steps, grouped into days in the city's time zone) |
| Air quality | `data/2.5/air_pollution` |

State lives in a single signal-based `WeatherService` (`src/app/core`). Each city change cancels any in-flight request, so fast searches never show stale results.

## Develop

```bash
npm install
npm start            # http://localhost:4200
```

Set your own key in `src/environments/environment*.ts` (`openWeatherApiKey`). Keys used in a browser are always visible to visitors, so use a free key that has no billing attached.

## Deploy

```bash
npm run deploy       # builds with base href /weather/ and publishes dist/ to the gh-pages branch
```
