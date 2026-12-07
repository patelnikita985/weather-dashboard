const API_URLS = {
  geocoding: "https://" + "geocoding-api." + "open-meteo" + ".com/v1/search",
  forecast: "https://" + "api." + "open-meteo" + ".com/v1/forecast"
};


const WEATHER_CODES = {
  0: "Clear",
  1: "Mainly Clear",
  2: "Partly Cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Rime Fog",
  51: "Light Drizzle",
  53: "Moderate Drizzle",
  55: "Dense Drizzle",
  61: "Slight Rain",
  63: "Moderate Rain",
  65: "Heavy Rain",
  71: "Slight Snow",
  73: "Moderate Snow",
  75: "Heavy Snow",
  80: "Slight Showers",
  81: "Moderate Showers",
  82: "Violent Showers",
  95: "Thunderstorm",
  96: "Thunderstorm with Hail",
  99: "Heavy Thunderstorm"
};

function getWeatherLabel(code) {
  return WEATHER_CODES[code] || "Clear / Cloudy";
}

const form = document.getElementById("form");
const cityInput = document.getElementById("city");
const searchBtn = document.getElementById("search-btn");
const statusArea = document.getElementById("status");
const currentWeatherEl = document.getElementById("current-weather");
const forecastGridEl = document.getElementById("forecast-container");

async function findCity(name) {
  const url = `${API_URLS.geocoding}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  
  if (!res.ok) {
    throw new Error("Network error while searching for the city.");
  }
  
  const data = await res.json();
  if (!data.results || data.results.length === 0) {
    throw new Error(`City "${name}" not found. Please check the spelling.`);
  }
  
  const city = data.results[0];
  return {
    name: city.name,
    country: city.country || "",
    lat: city.latitude,
    lon: city.longitude
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: 5
  });

  const res = await fetch(`${API_URLS.forecast}?${params.toString()}`);
  
  if (!res.ok) {
    throw new Error("Network error while fetching weather data.");
  }
  
  return res.json();
}

function renderWeather(city, weatherData) {
  currentWeatherEl.innerHTML = "";
  forecastGridEl.innerHTML = "";

  const locationDiv = document.createElement("div");
  locationDiv.className = "current-location";

  const cityTitle = document.createElement("h2");
  cityTitle.textContent = city.country ? `${city.name}, ${city.country}` : city.name;

  const conditionBadge = document.createElement("span");
  conditionBadge.className = "current-condition";
  conditionBadge.textContent = getWeatherLabel(weatherData.current.weather_code);

  locationDiv.append(cityTitle, conditionBadge);

  const tempDiv = document.createElement("div");
  tempDiv.className = "current-temp";
  tempDiv.textContent = `${Math.round(weatherData.current.temperature_2m)}°C`;

  currentWeatherEl.append(locationDiv, tempDiv);
  currentWeatherEl.classList.remove("hidden");

  const daily = weatherData.daily;
  for (let i = 0; i < daily.time.length; i++) {
    const card = document.createElement("div");
    card.className = "forecast-card";

    const dateObj = new Date(`${daily.time[i]}T00:00:00`);
    const dateEl = document.createElement("div");
    dateEl.className = "forecast-date";
    dateEl.textContent = dateObj.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric"
    });

    const labelEl = document.createElement("div");
    labelEl.className = "forecast-label";
    labelEl.textContent = getWeatherLabel(daily.weather_code[i]);

    const tempsEl = document.createElement("div");
    tempsEl.className = "forecast-temps";
    
    const maxSpan = document.createElement("span");
    maxSpan.textContent = `${Math.round(daily.temperature_2m_max[i])}° `;
    
    const minSpan = document.createElement("span");
    minSpan.className = "temp-min";
    minSpan.textContent = `/ ${Math.round(daily.temperature_2m_min[i])}°`;

    tempsEl.append(maxSpan, minSpan);
    card.append(dateEl, labelEl, tempsEl);
    forecastGridEl.appendChild(card);
  }

  forecastGridEl.classList.remove("hidden");
}

function setStatus(message, isError = false) {
  statusArea.textContent = message;
  statusArea.className = isError ? "status-area status-error" : "status-area";
}

async function handleSearch(cityName) {
  const trimmed = cityName.trim();
  
  if (!trimmed) {
    setStatus("Please enter a city name.", true);
    return;
  }

  setStatus("Loading weather data...");
  searchBtn.disabled = true;

  try {
    const city = await findCity(trimmed);
    const weatherData = await getWeather(city.lat, city.lon);
    
    renderWeather(city, weatherData);
    setStatus("");
    
    localStorage.setItem("lastCity", city.name);
  } catch (err) {
    currentWeatherEl.classList.add("hidden");
    forecastGridEl.classList.add("hidden");
    setStatus(err.message || "Something went wrong. Please try again.", true);
  } finally {
    searchBtn.disabled = false;
  }
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSearch(cityInput.value);
});

window.addEventListener("DOMContentLoaded", () => {
  const savedCity = localStorage.getItem("lastCity");
  if (savedCity) {
    cityInput.value = savedCity;
    handleSearch(savedCity);
  }
});
