/*
  Weatherly — Real-time weather dashboard
  1) Create a free API key at https://openweathermap.org/api
  2) Paste it into API_KEY below.
  Note: A key used in a front-end-only student project is visible to visitors.
  For production, move API requests behind a server-side endpoint.
*/
const API_KEY = "1d46dc156d61cab1b3460e3c0b5d1da0";
const API_BASE = "https://api.openweathermap.org/data/2.5";

const $ = (id) => document.getElementById(id);
const state = {
  current: null,
  forecast: [],
  saved: JSON.parse(localStorage.getItem("weatherlySaved") || "[]"),
  unit: localStorage.getItem("weatherlyUnit") || "metric",
  theme: localStorage.getItem("weatherlyTheme") || "dark",
  installPrompt: null
};

const weatherEmoji = (main, iconCode = "") => {
  const value = (main || "").toLowerCase();
  if (value.includes("thunder")) return "⛈️";
  if (value.includes("drizzle")) return "🌦️";
  if (value.includes("rain")) return "🌧️";
  if (value.includes("snow")) return "❄️";
  if (value.includes("mist") || value.includes("fog") || value.includes("haze") || value.includes("smoke")) return "🌫️";
  if (value.includes("cloud")) return iconCode.includes("n") ? "☁️" : "⛅";
  return iconCode.includes("n") ? "🌙" : "☀️";
};

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function setStatus(message = "", isError = false) {
  $("statusMessage").textContent = message;
  $("statusMessage").classList.toggle("error", isError);
}
function setLoading(loading) {
  $("loadingPanel").classList.toggle("hidden", !loading);
}
function formatTime(timestamp, timezoneOffset = 0) {
  if (!timestamp) return "--:--";
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })
    .format(new Date((timestamp + timezoneOffset) * 1000));
}
function tempUnit() { return state.unit === "metric" ? "°C" : "°F"; }
function speedUnit() { return state.unit === "metric" ? "km/h" : "mph"; }
function displayTemp(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "--";
  return `${Math.round(value)}${tempUnit()}`;
}
function savePreferences() {
  localStorage.setItem("weatherlyUnit", state.unit);
  localStorage.setItem("weatherlyTheme", state.theme);
}
function applyTheme() {
  document.body.classList.toggle("light", state.theme === "light");
  $("themeToggle").textContent = state.theme === "light" ? "☾" : "☼";
  $("appearanceSelect").value = state.theme;
  document.querySelector('meta[name="theme-color"]').setAttribute("content", state.theme === "light" ? "#f4f0ff" : "#17152f");
}
function showPage(page) {
  document.querySelectorAll(".page").forEach(el => el.classList.toggle("active", el.id === `page-${page}`));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.toggle("active", el.dataset.page === page));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (page === "saved") renderSavedCities();
}
document.querySelectorAll(".nav-item").forEach(button => button.addEventListener("click", () => showPage(button.dataset.page)));
document.querySelectorAll("[data-page-link]").forEach(link => link.addEventListener("click", e => { e.preventDefault(); showPage("home"); }));

function apiConfigured() {
  return API_KEY && API_KEY !== "YOUR_OPENWEATHERMAP_API_KEY";
}
async function apiFetch(url) {
  const response = await fetch(url);
  let data;
  try { data = await response.json(); } catch { throw new Error("The weather service returned an unreadable response."); }
  if (!response.ok) {
    const messages = {
      401: "Your API key is missing or not active yet. Check the API_KEY setting in script.js.",
      404: "We couldn't find that city. Check the spelling and try again.",
      429: "Too many requests. Please wait a moment and try again."
    };
    throw new Error(messages[response.status] || data.message || "Weather service is temporarily unavailable.");
  }
  return data;
}
function buildWeatherUrl(endpoint, params) {
  const query = new URLSearchParams({ ...params, appid: API_KEY });
  return `${API_BASE}/${endpoint}?${query.toString()}`;
}
async function fetchWeatherByCity(city) {
  if (!apiConfigured()) throw new Error("Add your OpenWeatherMap API key in script.js before searching for live weather.");
  const [current, forecast] = await Promise.all([
    apiFetch(buildWeatherUrl("weather", { q: city, units: state.unit })),
    apiFetch(buildWeatherUrl("forecast", { q: city, units: state.unit }))
  ]);
  return { current, forecast };
}
async function fetchWeatherByCoords(lat, lon) {
  if (!apiConfigured()) throw new Error("Add your OpenWeatherMap API key in script.js before using location weather.");
  const [current, forecast] = await Promise.all([
    apiFetch(buildWeatherUrl("weather", { lat, lon, units: state.unit })),
    apiFetch(buildWeatherUrl("forecast", { lat, lon, units: state.unit }))
  ]);
  return { current, forecast };
}
async function searchCity(city) {
  const query = city.trim();
  if (!query) { setStatus("Please enter a city name.", true); return; }
  setLoading(true); setStatus("");
  try {
    const result = await fetchWeatherByCity(query);
    renderWeather(result.current, result.forecast);
    $("cityInput").value = "";
    setStatus(`Showing live weather for ${result.current.name}.`);
    localStorage.setItem("weatherlyLastWeather", JSON.stringify({ current: result.current, forecast: result.forecast }));
  } catch (error) {
    setStatus(error.message, true);
  } finally { setLoading(false); }
}
$("searchForm").addEventListener("submit", e => {
  e.preventDefault();
  searchCity($("cityInput").value);
});
$("locationButton").addEventListener("click", () => {
  if (!navigator.geolocation) { setStatus("Location is not supported by this browser.", true); return; }
  if (!apiConfigured()) { setStatus("Add your OpenWeatherMap API key in script.js first.", true); return; }
  setLoading(true); setStatus("Requesting your location permission...");
  navigator.geolocation.getCurrentPosition(async position => {
    try {
      const result = await fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
      renderWeather(result.current, result.forecast);
      localStorage.setItem("weatherlyLastWeather", JSON.stringify({ current: result.current, forecast: result.forecast }));
      setStatus("Showing weather for your current location.");
    } catch (error) { setStatus(error.message, true); }
    finally { setLoading(false); }
  }, error => {
    setLoading(false);
    const message = error.code === 1 ? "Location permission was denied. You can still search for a city." : "We couldn't get your location. Please try again or search for a city.";
    setStatus(message, true);
  }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
});

function renderWeather(current, forecastResponse) {
  state.current = current;
  state.forecast = forecastResponse?.list || [];
  const weather = current.weather?.[0] || {};
  $("cityName").textContent = `${current.name}, ${current.sys?.country || ""}`;
  $("weatherDescription").textContent = weather.description || "Current conditions";
  $("temperature").innerHTML = `${Math.round(current.main.temp)}<span>°</span>`;
  $("feelsLike").textContent = `Feels like ${displayTemp(current.main.feels_like)}`;
  $("weatherArt").textContent = weatherEmoji(weather.main, weather.icon || "");
  $("weatherSummary").textContent = `${weather.main || "Weather"} · ${Math.round(current.main.temp_min)}° / ${Math.round(current.main.temp_max)}°`;
  $("updatedAt").textContent = `Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  $("humidity").innerHTML = `${current.main.humidity}<small>%</small>`;
  $("wind").innerHTML = `${Math.round(current.wind.speed * (state.unit === "metric" ? 3.6 : 1))}<small> ${speedUnit()}</small>`;
  $("windDirection").textContent = current.wind.deg != null ? `Direction ${current.wind.deg}°` : "Current wind";
  $("pressure").innerHTML = `${current.main.pressure}<small> hPa</small>`;
  $("visibility").innerHTML = `${current.visibility != null ? (current.visibility / 1000).toFixed(1) : "--"}<small> km</small>`;
 // Rain chance for the next 24 hours
const next24Hours = state.forecast.slice(0, 8);

const rainChance = next24Hours.length
  ? Math.round(
      Math.max(...next24Hours.map(item => item.pop ?? 0)) * 100
    )
  : 0;

$("rainChance").textContent = `${rainChance}%`;
$("rainDescription").textContent = "Chance of precipitation";
  $("clouds").innerHTML = `${current.clouds?.all ?? "--"}<small>%</small>`;
  $("sunrise").textContent = formatTime(current.sys?.sunrise, current.timezone || 0);
  $("sunset").textContent = formatTime(current.sys?.sunset, current.timezone || 0);
  $("forecastLocation").textContent = `Forecast for ${current.name}, ${current.sys?.country || ""}`;
  renderForecast();
  updateSaveButton();
}

function getDailyForecast(items) {
  const days = new Map();

  items.forEach(item => {
    const date = new Date(item.dt * 1000);
    const key = date.toISOString().slice(0, 10);

    if (!days.has(key)) days.set(key, []);
    days.get(key).push(item);
  });

  const today = new Date().toISOString().slice(0, 10);

  return [...days.entries()]
    .filter(([key]) => key !== today)
    .slice(0, 5)
    .map(([key, entries]) => {
      const noon = entries.reduce((best, item) =>
        Math.abs(new Date(item.dt * 1000).getUTCHours() - 12) <
        Math.abs(new Date(best.dt * 1000).getUTCHours() - 12)
          ? item : best, entries[0]);

      return {
        key,
        item: noon,
        min: Math.min(...entries.map(x => x.main.temp_min)),
        max: Math.max(...entries.map(x => x.main.temp_max)),
        rainChance: Math.round(
          Math.max(...entries.map(x => x.pop ?? 0)) * 100
        )
      };
    });
}
function renderForecast() {
  const list = getDailyForecast(state.forecast);
  if (!list.length) {
    $("forecastList").innerHTML = `<div class="empty-state"><span>☁️</span><h3>Your forecast is waiting</h3><p>Search for a city on the Home tab to load its 5-day forecast.</p></div>`;
    return;
  }
  $("forecastList").innerHTML = list.map(day => {
    const weather = day.item.weather?.[0] || {};
    const date = new Date(`${day.key}T12:00:00`);
    const dayName = date.toLocaleDateString(undefined, { weekday: "long" });
    const dateText = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return `<article class="forecast-row">
      <div><div class="forecast-day">${dayName}</div><div class="forecast-date">${dateText}</div></div>
      <div class="forecast-icon" aria-label="${weather.description || "Weather"}">${weatherEmoji(weather.main, weather.icon || "")}</div>
      <div class="forecast-desc">${weather.description || ""}</div>
      <div class="forecast-rain">🌧️ Rain chance: ${day.rainChance}%</div>
      <div class="forecast-temp">${Math.round(day.max)}° <small>${Math.round(day.min)}°</small></div>
    </article>`;
  }).join("");
}
function currentCityKey() {
  return state.current ? `${state.current.name}, ${state.current.sys?.country || ""}` : "";
}
function updateSaveButton() {
  const key = currentCityKey().toLowerCase();
  const saved = state.saved.some(city => city.key === key);
  $("saveCityButton").classList.toggle("saved", saved);
  $("saveCityButton").textContent = saved ? "♥" : "♡";
  $("saveCityButton").title = saved ? "Remove saved city" : "Save this city";
}
$("saveCityButton").addEventListener("click", () => {
  if (!state.current) { showToast("Search for a city first."); return; }
  const name = currentCityKey();
  const key = name.toLowerCase();
  if (state.saved.some(city => city.key === key)) {
    state.saved = state.saved.filter(city => city.key !== key);
    showToast("City removed from saved cities.");
  } else {
    state.saved.push({ name, key, id: state.current.id });
    showToast(`${name} saved to your cities.`);
  }
  localStorage.setItem("weatherlySaved", JSON.stringify(state.saved));
  updateSaveButton();
});
function renderSavedCities() {
  if (!state.saved.length) {
    $("savedList").innerHTML = `<div class="empty-state"><span>♡</span><h3>No saved cities yet</h3><p>Tap the heart on a city's weather card to save it here.</p></div>`;
    return;
  }
  $("savedList").innerHTML = state.saved.map(city => `<article class="saved-city">
    <div class="saved-city-info"><strong>${escapeHtml(city.name)}</strong><small>Saved location</small></div>
    <div class="saved-city-actions"><button data-open-city="${escapeHtml(city.name)}">View weather →</button><button class="remove-city" data-remove-city="${escapeHtml(city.key)}" aria-label="Remove ${escapeHtml(city.name)}">✕</button></div>
  </article>`).join("");
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}
$("savedList").addEventListener("click", e => {
  const open = e.target.closest("[data-open-city]");
  const remove = e.target.closest("[data-remove-city]");
  if (open) { showPage("home"); searchCity(open.dataset.openCity); }
  if (remove) {
    state.saved = state.saved.filter(city => city.key !== remove.dataset.removeCity);
    localStorage.setItem("weatherlySaved", JSON.stringify(state.saved));
    renderSavedCities(); updateSaveButton(); showToast("Saved city removed.");
  }
});

$("unitSelect").addEventListener("change", async e => {
  state.unit = e.target.value; savePreferences();
  if (state.current) await searchCity(state.current.name);
});
$("appearanceSelect").addEventListener("change", e => {
  state.theme = e.target.value; savePreferences(); applyTheme();
});
$("themeToggle").addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  savePreferences(); applyTheme();
  $("appearanceSelect").value = state.theme;
});
$("resetButton").addEventListener("click", () => {
  if (!confirm("Reset saved cities and Weatherly preferences on this device?")) return;
  localStorage.removeItem("weatherlySaved");
  localStorage.removeItem("weatherlyUnit");
  localStorage.removeItem("weatherlyTheme");
  state.saved = []; state.unit = "metric"; state.theme = "dark";
  $("unitSelect").value = state.unit; applyTheme(); renderSavedCities(); updateSaveButton();
  showToast("Weatherly preferences have been reset.");
});

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  state.installPrompt = event;
  $("installButton").classList.remove("hidden");
});
async function installApp() {
  if (state.installPrompt) {
    state.installPrompt.prompt();
    const choice = await state.installPrompt.userChoice;
    if (choice.outcome === "accepted") showToast("Weatherly installation started.");
    state.installPrompt = null;
    $("installButton").classList.add("hidden");
  } else {
    showToast("To install: use your browser menu and choose Install app or Add to Home Screen.");
  }
}
$("installButton").addEventListener("click", installApp);
$("settingsInstallButton").addEventListener("click", installApp);
window.addEventListener("appinstalled", () => showToast("Weatherly has been installed!"));

function updateDate() {
  const now = new Date();
  $("dateLabel").textContent = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const hour = now.getHours();
  $("homeTitle").innerHTML = `${hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"}<span class="accent">.</span>`;
}
async function init() {
  $("unitSelect").value = state.unit;
  applyTheme(); updateDate(); renderSavedCities();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    try { await navigator.serviceWorker.register("./service-worker.js"); }
    catch (error) { console.warn("Service worker registration failed:", error); }
  }
  const cached = localStorage.getItem("weatherlyLastWeather");
  if (cached) {
    try {
      const data = JSON.parse(cached);
      if (data.current && data.forecast) {
        renderWeather(data.current, data.forecast);
        setStatus("Showing your last viewed weather. Search to refresh live data.");
      }
    } catch { localStorage.removeItem("weatherlyLastWeather"); }
  }
  if (!apiConfigured()) {
    setStatus("Setup needed: add your OpenWeatherMap API key in script.js to load live weather.", true);
    $("cityName").textContent = "Welcome to Weatherly";
    $("weatherDescription").textContent = "Your weather companion is ready";
    $("weatherSummary").textContent = "Add your API key to see live conditions";
  } else if (!cached) {
    searchCity("Thanjavur");
  }
}
init();
