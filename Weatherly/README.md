# Weatherly — Your Weather, Your World

A responsive real-time weather dashboard and installable Progressive Web App (PWA), built with HTML, CSS and vanilla JavaScript.

## Features

- Search weather by city name
- Current temperature, feels-like temperature, humidity, wind, pressure, visibility and cloud cover
- Sunrise and sunset times
- 5-day forecast
- Save and remove favourite cities
- Celsius / Fahrenheit selection
- Dark Midnight Purple and light themes
- Optional location-based weather (with browser permission)
- Installable PWA with app icons and offline app-shell caching
- Last viewed weather retained locally for offline viewing

## 1. Get an API key

1. Create an account at [OpenWeather](https://openweathermap.org/).
2. Generate an API key from your account.
3. Open `script.js`.
4. Replace `YOUR_OPENWEATHERMAP_API_KEY` with your key:

```js
const API_KEY = "paste_your_api_key_here";
```

New API keys may take a little time to become active. The app uses OpenWeatherMap's Current Weather and 5 Day / 3 Hour Forecast endpoints.

**Security note:** This front-end-only assignment project exposes its API key in the browser. Do not use a personal or paid production key here. A public production app should make API requests through a server-side endpoint.

## 2. Run locally

PWA service workers and browser geolocation require localhost or HTTPS. Do not open `index.html` by double-clicking it.

### Option A: VS Code Live Server

1. Open the `Weatherly` folder in VS Code.
2. Install the **Live Server** extension if needed.
3. Right-click `index.html`.
4. Select **Open with Live Server**.
5. The app should open at a localhost URL.

### Option B: Python local server

From the project folder, run:

```bash
python -m http.server 5500
```

Then visit `http://localhost:5500`.

## 3. Deploy with Netlify

1. Add the completed project to a GitHub repository.
2. Sign in to Netlify and choose **Add new site → Import an existing project**.
3. Connect the repository.
4. Leave the build command blank.
5. Set the publish directory to the repository root (`.`).
6. Deploy.
7. Open the HTTPS URL and test the app.

You can also deploy by dragging the project folder (not the ZIP itself) into Netlify's manual deploy area.

## 4. Install the PWA

- **Android / Chrome:** Open the HTTPS site, then use the browser's Install app option or the app's Install button when available.
- **iPhone / iPad:** Open the HTTPS site in Safari, tap Share, then choose Add to Home Screen. iOS does not use the same `beforeinstallprompt` button flow as Chromium browsers.
- **Windows / desktop Chromium:** Open the HTTPS site and choose Install Weatherly from the browser's install icon or menu.

## 5. Test checklist

- [ ] Add API key and wait for it to activate.
- [ ] Search for a valid city (e.g. Chennai).
- [ ] Search for a misspelled city and check the error message.
- [ ] Check current weather metrics and 5-day forecast.
- [ ] Save a city, refresh, and confirm it remains saved.
- [ ] Remove a saved city.
- [ ] Switch Celsius / Fahrenheit.
- [ ] Switch Midnight Purple / Light Lavender.
- [ ] Test location weather after granting permission.
- [ ] Install from an HTTPS deployment.
- [ ] Open the app once, then test the offline app shell.

## Notes and limitations

- OpenWeatherMap's UV index is not included in the current weather endpoint used here, so the dashboard displays “Not included in this API endpoint” instead of inventing a value.
- Forecast data is supplied in 3-hour intervals and grouped into five daily summaries.
- Weather API calls require internet access. The service worker caches the app files, not live API responses. The last successful weather response is saved locally by the app.
- Some browser installation prompts appear only after certain browser engagement conditions are met.
