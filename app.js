const API_KEY = '67ea219b9357931951d5fbe22237d4aa';
const BASE    = 'https://api.openweathermap.org/data/2.5';

let isCelsius    = true;
let currentData  = null;
let forecastData = null;
let history      = JSON.parse(localStorage.getItem('skyHistory') || '[]');

const searchInput = document.getElementById('searchInput');
const searchBtn   = document.getElementById('searchBtn');
const geoBtn      = document.getElementById('geoBtn');
const unitToggle  = document.getElementById('unitToggle');
const unitLabel   = document.getElementById('unitLabel');
const loader      = document.getElementById('loader');
const errorBox    = document.getElementById('errorBox');
const errorMsg    = document.getElementById('errorMsg');
const mainContent = document.getElementById('mainContent');
const historyEl   = document.getElementById('searchHistory');

renderHistory();
generateParticles();
mainContent.classList.add('hidden');

searchBtn.addEventListener('click', () => doSearch(searchInput.value.trim()));
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(searchInput.value.trim()); });
geoBtn.addEventListener('click', getLocation);
unitToggle.addEventListener('click', toggleUnit);

async function doSearch(city) {
  if (!city) return;
  showLoader();
  try {
    const [weather, forecast] = await Promise.all([
      fetchJSON(`${BASE}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`),
      fetchJSON(`${BASE}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`)
    ]);
    currentData  = weather;
    forecastData = forecast;
    renderAll();
    addHistory(city);
  } catch (e) {
    showError(e.message || 'City not found. Please try again.');
  }
}

async function searchByCoords(lat, lon) {
  showLoader();
  try {
    const [weather, forecast] = await Promise.all([
      fetchJSON(`${BASE}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`),
      fetchJSON(`${BASE}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`)
    ]);
    currentData  = weather;
    forecastData = forecast;
    renderAll();
    addHistory(weather.name);
  } catch (e) {
    showError('Could not fetch weather for your location.');
  }
}

async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `Error ${res.status}`);
  }
  return res.json();
}

function getLocation() {
  if (!navigator.geolocation) return showError('Geolocation not supported.');
  geoBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
  navigator.geolocation.getCurrentPosition(
    pos => {
      geoBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>';
      searchByCoords(pos.coords.latitude, pos.coords.longitude);
    },
    () => {
      geoBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>';
      showError('Location access denied.');
    }
  );
}

function toggleUnit() {
  isCelsius = !isCelsius;
  unitLabel.textContent = isCelsius ? '°C / °F' : '°F / °C';
  if (currentData) renderAll();
}

function toDisplay(c) {
  return isCelsius ? `${Math.round(c)}°C` : `${Math.round(c * 9/5 + 32)}°F`;
}

function renderAll() {
  hideLoader();
  hideError();
  mainContent.classList.remove('hidden');
  renderCurrent();
  renderExtras();
  renderHourly();
  renderDaily();
  renderCompass();
  renderSunArc();
  setBackground();
}

function renderCurrent() {
  const d  = currentData;
  const tz = d.timezone;

  document.getElementById('cityName').textContent    = `${d.name}, ${d.sys.country}`;
  document.getElementById('countryDate').textContent = formatDate(Date.now(), tz);
  document.getElementById('temperature').textContent = toDisplay(d.main.temp);
  document.getElementById('feelsLike').textContent   = `Feels like ${toDisplay(d.main.feels_like)}`;
  document.getElementById('weatherDesc').textContent = d.weather[0].description;
  document.getElementById('weatherIcon').src         = `https://openweathermap.org/img/wn/${d.weather[0].icon}@2x.png`;
  document.getElementById('humidity').textContent    = `${d.main.humidity}%`;
  document.getElementById('windSpeed').textContent   = `${(d.wind.speed * 3.6).toFixed(1)} km/h`;
  document.getElementById('pressure').textContent    = `${d.main.pressure} hPa`;
  document.getElementById('visibility').textContent  = `${(d.visibility / 1000).toFixed(1)} km`;
  document.getElementById('sunrise').textContent     = formatTime(d.sys.sunrise, tz);
  document.getElementById('sunset').textContent      = formatTime(d.sys.sunset, tz);
}

function renderExtras() {
  const d     = currentData;
  const uv    = estimateUV(d.weather[0].id, d.clouds.all);
  const uvPct = Math.min(uv / 11 * 100, 100);
  const rain  = d.rain ? (d.rain['1h'] || 0) : 0;
  const snow  = d.snow ? (d.snow['1h'] || 0) : 0;
  const dew   = dewPoint(d.main.temp, d.main.humidity);

  document.getElementById('uvFill').style.width       = `${uvPct}%`;
  document.getElementById('uvValue').textContent      = uv;
  document.getElementById('uvLabel').textContent      = uvCategory(uv);
  document.getElementById('precipValue').textContent  = `${(rain + snow).toFixed(1)} mm`;
  document.getElementById('minMaxValue').textContent  = `${toDisplay(d.main.temp_min)} / ${toDisplay(d.main.temp_max)}`;
  document.getElementById('dewPoint').textContent     = toDisplay(dew);
}

function renderHourly() {
  const container = document.getElementById('hourlyForecast');
  container.innerHTML = '';
  const now   = Date.now() / 1000;
  const items = forecastData.list.filter(i => i.dt > now).slice(0, 12);

  items.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'hourly-item' + (idx === 0 ? ' active' : '');
    const pop = Math.round((item.pop || 0) * 100);
    div.innerHTML = `
      <div class="hourly-time">${formatHour(item.dt, currentData.timezone)}</div>
      <img src="https://openweathermap.org/img/wn/${item.weather[0].icon}.png" alt="${item.weather[0].description}"/>
      <div class="hourly-temp">${toDisplay(item.main.temp)}</div>
      ${pop > 0 ? `<div class="hourly-pop"><i class="fa-solid fa-droplet" style="font-size:0.6rem"></i> ${pop}%</div>` : ''}
    `;
    container.appendChild(div);
  });
}

function renderDaily() {
  const container = document.getElementById('dailyForecast');
  container.innerHTML = '';
  const days = {};

  forecastData.list.forEach(item => {
    const day = new Date(item.dt * 1000).toLocaleDateString('en-US', { weekday: 'short' });
    if (!days[day]) days[day] = { temps: [], icons: [], descs: [], pops: [] };
    days[day].temps.push(item.main.temp);
    days[day].icons.push(item.weather[0].icon);
    days[day].descs.push(item.weather[0].description);
    days[day].pops.push(item.pop || 0);
  });

  const today   = new Date().toLocaleDateString('en-US', { weekday: 'short' });
  const entries = Object.entries(days).filter(([k]) => k !== today).slice(0, 5);

  entries.forEach(([day, data]) => {
    const high = Math.max(...data.temps);
    const low  = Math.min(...data.temps);
    const icon = data.icons[Math.floor(data.icons.length / 2)];
    const desc = data.descs[Math.floor(data.descs.length / 2)];
    const pop  = Math.round(Math.max(...data.pops) * 100);
    const div  = document.createElement('div');
    div.className = 'daily-item';
    div.innerHTML = `
      <div class="daily-day">${day}</div>
      <img src="https://openweathermap.org/img/wn/${icon}@2x.png" alt="${desc}"/>
      <div class="daily-desc">${desc}</div>
      <div class="daily-temps">
        <span class="daily-high">${toDisplay(high)}</span>
        <span class="daily-low">${toDisplay(low)}</span>
      </div>
      ${pop > 0 ? `<div class="daily-pop"><i class="fa-solid fa-droplet" style="font-size:0.6rem"></i> ${pop}%</div>` : ''}
    `;
    container.appendChild(div);
  });
}

function renderCompass() {
  const deg = currentData.wind.deg || 0;
  document.getElementById('compassNeedle').style.transform = `rotate(${deg}deg)`;
  document.getElementById('windDirLabel').textContent = `${degToCompass(deg)} — ${(currentData.wind.speed * 3.6).toFixed(1)} km/h`;
}

function renderSunArc() {
  const { sunrise, sunset } = currentData.sys;
  const now      = Date.now() / 1000;
  const tz       = currentData.timezone;
  const total    = sunset - sunrise;
  const elapsed  = Math.max(0, Math.min(now - sunrise, total));
  const progress = total > 0 ? elapsed / total : 0;
  const t        = progress;
  const x        = Math.pow(1-t,2)*10  + 2*(1-t)*t*100  + Math.pow(t,2)*190;
  const y        = Math.pow(1-t,2)*100 + 2*(1-t)*t*(-20) + Math.pow(t,2)*100;

  document.getElementById('sunriseLabel2').textContent         = formatTime(sunrise, tz);
  document.getElementById('sunsetLabel2').textContent          = formatTime(sunset, tz);
  document.getElementById('sunArcPath').style.strokeDashoffset = 300 - progress * 300;
  document.getElementById('sunDot').setAttribute('cx', x);
  document.getElementById('sunDot').setAttribute('cy', y);
}

function setBackground() {
  const id      = currentData.weather[0].id;
  const isNight = currentData.weather[0].icon.endsWith('n');

  document.body.className = '';
  if      (id >= 200 && id < 300) document.body.classList.add('bg-stormy');
  else if (id >= 300 && id < 600) document.body.classList.add('bg-rainy');
  else if (id >= 600 && id < 700) document.body.classList.add('bg-snowy');
  else if (id >= 700 && id < 800) document.body.classList.add('bg-foggy');
  else if (id === 800)            document.body.classList.add(isNight ? 'bg-clear-night' : 'bg-clear-day');
  else                            document.body.classList.add('bg-cloudy');

  generateParticles();
}

function generateParticles() {
  const container = document.getElementById('particles');
  container.innerHTML = '';
  for (let i = 0; i < 18; i++) {
    const p    = document.createElement('div');
    const size = Math.random() * 6 + 2;
    p.className     = 'particle';
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random()*100}%;
      animation-duration:${Math.random()*15+10}s;
      animation-delay:${Math.random()*10}s;
      opacity:${Math.random()*0.4+0.1};
    `;
    container.appendChild(p);
  }
}

function addHistory(city) {
  const name = city.trim();
  history = [name, ...history.filter(h => h.toLowerCase() !== name.toLowerCase())].slice(0, 6);
  localStorage.setItem('skyHistory', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  historyEl.innerHTML = '';
  history.forEach(city => {
    const tag = document.createElement('div');
    tag.className = 'history-tag';
    tag.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i>${city}`;
    tag.addEventListener('click', () => { searchInput.value = city; doSearch(city); });
    historyEl.appendChild(tag);
  });
}

function showLoader() {
  loader.classList.add('active');
  mainContent.classList.add('hidden');
  hideError();
}
function hideLoader() { loader.classList.remove('active'); }
function showError(msg) {
  hideLoader();
  mainContent.classList.add('hidden');
  errorMsg.textContent = msg;
  errorBox.classList.add('active');
}
function hideError() { errorBox.classList.remove('active'); }

function formatDate(tsMs, tz) {
  const d = new Date((tsMs / 1000 + tz + new Date().getTimezoneOffset() * 60) * 1000);
  return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}
function formatTime(ts, tz) {
  const d = new Date((ts + tz + new Date().getTimezoneOffset() * 60) * 1000);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}
function formatHour(ts, tz) {
  const d = new Date((ts + tz + new Date().getTimezoneOffset() * 60) * 1000);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function dewPoint(temp, humidity) {
  const a     = 17.27, b = 237.7;
  const alpha = (a * temp) / (b + temp) + Math.log(humidity / 100);
  return (b * alpha) / (a - alpha);
}

function estimateUV(id, clouds) {
  if (id >= 200 && id < 600) return Math.floor(Math.random() * 2 + 1);
  if (id >= 600 && id < 800) return 1;
  if (id === 800) return Math.max(1, Math.round(10 - clouds / 15));
  return Math.max(1, Math.round(7 - clouds / 20));
}

function uvCategory(uv) {
  if (uv <= 2)  return 'Low';
  if (uv <= 5)  return 'Moderate';
  if (uv <= 7)  return 'High';
  if (uv <= 10) return 'Very High';
  return 'Extreme';
}

function degToCompass(deg) {
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

window.addEventListener('load', () => {
  if (history.length > 0) {
    searchInput.value = history[0];
    doSearch(history[0]);
  } else {
    doSearch('Coimbatore');
  }
});
