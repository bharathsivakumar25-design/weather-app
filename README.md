
# SkyPulse — Weather App

A clean, responsive weather app built with HTML, CSS, and JavaScript. Uses the OpenWeatherMap API to show real-time weather data for any city in the world.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

---

## What it does

- Search weather for any city
- Detects your current location automatically
- Shows current temperature, humidity, wind, pressure, visibility
- Hourly forecast for the next 12 hours
- 5-day forecast with daily high/low
- UV index, dew point, precipitation, min/max temperature
- Wind direction compass
- Sunrise/sunset arc that moves based on actual time
- Switches between Celsius and Fahrenheit
- Remembers your recent searches
- Background changes based on weather (rainy, stormy, snowy, etc.)

---

## Getting started

You'll need a free API key from [OpenWeatherMap](https://openweathermap.org/api). Takes about 2 minutes to sign up.

1. Clone or download this repo
2. Open `app.js` and replace the API key on line 1:
   ```js
   const API_KEY = 'your_api_key_here';
   ```
3. Open `index.html` in your browser

That's it. No installs, no build tools, no dependencies.

> New API keys take up to 2 hours to activate. If you get a 401 error on first run, just wait a bit and try again.

---

## Project structure

```
Weather App/
├── index.html      — page structure
├── style.css       — all styling
├── app.js          — all logic
└── README.md
```

---

## Built with

- [OpenWeatherMap API](https://openweathermap.org/api) — weather data
- [Font Awesome](https://fontawesome.com) — icons
- [Google Fonts (Inter)](https://fonts.google.com/specimen/Inter) — typography

---

## Notes

- The UV index is estimated from cloud cover since the free API tier doesn't include real UV data
- Search history is saved in the browser's localStorage, so it persists between sessions
- Fully responsive — works on mobile, tablet, and desktop

# weather-app

