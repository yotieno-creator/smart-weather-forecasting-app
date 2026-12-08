
/* =========================================
   SKYCAST SMART WEATHER APPLICATION
   VANILLA JAVASCRIPT
========================================= */

/* 1. CONFIGURATION
   Enter your own OpenWeatherMap API key.
*/

const API_KEY = "e2bef17e5639a655ead35f65c76c3b36";

const API_BASE = "https://api.openweathermap.org";

const STORAGE_KEYS = {
    unit: "skycast_temperature_unit",
    favorites: "skycast_favorite_cities"
};


/* 2. APPLICATION STATE */

let currentUnit =
    localStorage.getItem(STORAGE_KEYS.unit) || "metric";

let currentWeather = null;
let currentForecast = null;
let currentCity = null;

let favoriteCities = JSON.parse(
    localStorage.getItem(STORAGE_KEYS.favorites) || "[]"
);


/* 3. HTML ELEMENT REFERENCES */

const searchForm = document.getElementById("search-form");
const citySearch = document.getElementById("city-search");

const errorMessage = document.getElementById("error-message");
const loadingIndicator = document.getElementById("loading-indicator");

const cityName = document.getElementById("city-name");
const countryName = document.getElementById("country-name");

const temperature = document.getElementById("temperature");
const weatherDescription = document.getElementById("weather-description");

const temperatureRange = document.getElementById("temperature-range");
const feelsLike = document.getElementById("feels-like");

const weatherIcon = document.getElementById("weather-icon");
const weatherIconFallback = document.getElementById("weather-icon-fallback");

const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("wind-speed");
const pressure = document.getElementById("pressure");
const visibility = document.getElementById("visibility");

const sunrise = document.getElementById("sunrise");
const sunset = document.getElementById("sunset");

const hourlyForecast = document.getElementById("hourly-forecast");
const dailyForecast = document.getElementById("daily-forecast");

const favoriteContainer = document.getElementById("favourite-cities");

const favoriteButton = document.getElementById("add-favourite");

const weatherBackground = document.getElementById("weather-background");


/* 4. GENERAL APPLICATION FUNCTIONS */

function showLoading(show) {

    loadingIndicator.hidden = !show;

}

function showError(message) {

    errorMessage.textContent = message;

    errorMessage.hidden = false;

}

function clearError() {

    errorMessage.textContent = "";

    errorMessage.hidden = true;

}

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);

}

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


/* 5. API REQUEST FUNCTION */

async function apiRequest(url) {

    const response = await fetch(url);

    const data = await response.json();

    if (!response.ok) {

        if (response.status === 401) {
            throw new Error(
                "Invalid API key. Check your OpenWeatherMap API key."
            );
        }

        if (response.status === 404) {
            throw new Error("The requested location was not found.");
        }

        if (response.status === 429) {
            throw new Error(
                "API request limit reached. Please try again later."
            );
        }

        throw new Error(
            data.message || "Unable to retrieve weather information."
        );

    }

    return data;

}


/* 6. CITY SEARCH / GEOCODING */

async function searchCity(city) {

    if (!API_KEY || API_KEY === "YOUR_OPENWEATHERMAP_API_KEY") {

        throw new Error(
            "Please add your OpenWeatherMap API key in app.js."
        );

    }

    const url = new URL(
        `${API_BASE}/geo/1.0/direct`
    );

    url.search = new URLSearchParams({

        q: city,
        limit: 5,
        appid: API_KEY

    });

    const results = await apiRequest(url);

    if (!results.length) {

        throw new Error(
            "City not found. Check the spelling and try again."
        );

    }

    return results[0];

}


/* 7. CURRENT WEATHER */

async function getCurrentWeather(lat, lon) {

    const url = new URL(
        `${API_BASE}/data/2.5/weather`
    );

    url.search = new URLSearchParams({

        lat,
        lon,
        appid: API_KEY,
        units: "metric"

    });

    return apiRequest(url);

}


/* 8. FIVE-DAY WEATHER FORECAST */

async function getWeatherForecast(lat, lon) {

    const url = new URL(
        `${API_BASE}/data/2.5/forecast`
    );

    url.search = new URLSearchParams({

        lat,
        lon,
        appid: API_KEY,
        units: "metric"

    });

    return apiRequest(url);

}


/* 9. TEMPERATURE CONVERSION */

function convertTemperature(celsius) {

    if (currentUnit === "imperial") {

        return (celsius * 9 / 5) + 32;

    }

    return celsius;

}

function formatTemperature(value) {

    return `${Math.round(convertTemperature(value))}°${
        currentUnit === "imperial" ? "F" : "C"
    }`;

}


/* 10. WIND SPEED CONVERSION */

function formatWind(speed) {

    if (currentUnit === "imperial") {

        return `${Math.round(speed * 2.23694)} mph`;

    }

    return `${Math.round(speed * 3.6)} km/h`;

}


/* 11. WEATHER ICON */

function getWeatherIcon(iconCode) {

    return `https://openweathermap.org/img/wn/${iconCode}@2x.png`;

}


/* 12. TIME CONVERSION */

function formatLocalTime(timestamp, timezoneOffset) {

    const date = new Date(
        (timestamp + timezoneOffset) * 1000
    );

    return date.toLocaleTimeString("en-GB", {

        timeZone: "UTC",
        hour: "2-digit",
        minute: "2-digit"

    });

}


/* 13. WEATHER BACKGROUNDS */

function updateWeatherBackground(condition) {

    const classes = [

        "weather-clear",
        "weather-clouds",
        "weather-rain",
        "weather-snow",
        "weather-storm",
        "weather-mist"

    ];

    weatherBackground.classList.remove(...classes);

    const weather = condition.toLowerCase();

    if (weather.includes("cloud")) {

        weatherBackground.classList.add("weather-clouds");

    } else if (
        weather.includes("rain") ||
        weather.includes("drizzle")
    ) {

        weatherBackground.classList.add("weather-rain");

    } else if (weather.includes("snow")) {

        weatherBackground.classList.add("weather-snow");

    } else if (weather.includes("thunder")) {

        weatherBackground.classList.add("weather-storm");

    } else if (
        ["mist", "fog", "haze", "smoke", "dust"]
            .some(item => weather.includes(item))
    ) {

        weatherBackground.classList.add("weather-mist");

    } else {

        weatherBackground.classList.add("weather-clear");

    }

}


/* 14. RENDER CURRENT WEATHER */

function displayCurrentWeather(data) {

    const weather = data.weather[0];

    const timezone = data.timezone;

    currentWeather = data;

    cityName.textContent = data.name;

    countryName.textContent = data.sys.country || "";

    temperature.textContent =
        formatTemperature(data.main.temp);

    weatherDescription.textContent =
        weather.description;

    temperatureRange.textContent =
        `High: ${formatTemperature(data.main.temp_max)} | Low: ${formatTemperature(data.main.temp_min)}`;

    feelsLike.textContent =
        formatTemperature(data.main.feels_like);

    humidity.textContent =
        `${data.main.humidity}%`;

    windSpeed.textContent =
        formatWind(data.wind.speed);

    pressure.textContent =
        `${data.main.pressure} hPa`;

    visibility.textContent =
        `${(data.visibility / 1000).toFixed(1)} km`;

    sunrise.textContent =
        formatLocalTime(data.sys.sunrise, timezone);

    sunset.textContent =
        formatLocalTime(data.sys.sunset, timezone);

    document.getElementById("updated-at").textContent =
        new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });

    weatherIcon.src = getWeatherIcon(weather.icon);

    weatherIcon.alt = weather.description;

    weatherIcon.hidden = false;

    weatherIconFallback.hidden = true;

    updateWeatherBackground(weather.main);

    updateFavoriteButton();

}


/* 15. HOURLY FORECAST */

function displayHourlyForecast(data) {

    const forecasts = data.list.slice(0, 8);

    hourlyForecast.innerHTML = "";

    forecasts.forEach((item, index) => {

        const date = new Date(item.dt * 1000);

        const time = index === 0
            ? "Next"
            : date.toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            });

        const icon = getWeatherIcon(
            item.weather[0].icon
        );

        const card = document.createElement("article");

        card.className = "hour-card";

        const timeElement = document.createElement("p");
        timeElement.textContent = time;

        const image = document.createElement("img");
        image.src = icon;
        image.alt = item.weather[0].description;

        const temp = document.createElement("strong");
        temp.textContent = formatTemperature(item.main.temp);

        const description = document.createElement("p");
        description.textContent = item.weather[0].description;

        card.append(
            timeElement,
            image,
            temp,
            description
        );

        hourlyForecast.appendChild(card);

    });

}


/* 16. FIVE-DAY FORECAST */

function displayDailyForecast(data, timezoneOffset) {

    const days = {};

    data.list.forEach(item => {

        const localDate = new Date(
            (item.dt + timezoneOffset) * 1000
        );

        const key = localDate.toISOString().slice(0, 10);

        if (!days[key]) {

            days[key] = [];

        }

        days[key].push(item);

    });

    const dailyData = Object.values(days).slice(0, 5);

    dailyForecast.innerHTML = "";

    dailyData.forEach((entries, index) => {

        const representative = entries.reduce(
            (best, current) =>
                Math.abs(
                    ((current.dt + timezoneOffset) % 86400) - 43200
                ) <
                Math.abs(
                    ((best.dt + timezoneOffset) % 86400) - 43200
                )
                    ? current
                    : best
        );

        const minimum = Math.min(
            ...entries.map(item => item.main.temp_min)
        );

        const maximum = Math.max(
            ...entries.map(item => item.main.temp_max)
        );

        const date = new Date(
            (representative.dt + timezoneOffset) * 1000
        );

        const dayName = index === 0
            ? "Today"
            : date.toLocaleDateString("en-GB", {
                timeZone: "UTC",
                weekday: "long"
            });

        const card = document.createElement("div");

        card.className = "daily-card";

        const day = document.createElement("strong");
        day.textContent = dayName;

        const weather = document.createElement("span");

        const image = document.createElement("img");

        image.src = getWeatherIcon(
            representative.weather[0].icon
        );

        image.alt = representative.weather[0].description;

        weather.append(
            image,
            document.createTextNode(
                representative.weather[0].description
            )
        );

        const range = document.createElement("strong");

        range.textContent =
            `${formatTemperature(maximum)} / ${formatTemperature(minimum)}`;

        card.append(day, weather, range);

        dailyForecast.appendChild(card);

    });

}


/* 17. LOAD WEATHER USING COORDINATES */

async function loadWeather(lat, lon, place = null) {

    clearError();

    showLoading(true);

    try {

        const results = await Promise.all([

            getCurrentWeather(lat, lon),

            getWeatherForecast(lat, lon)

        ]);

        currentWeather = results[0];

        currentForecast = results[1];

        currentCity = place || {

            name: currentWeather.name,
            country: currentWeather.sys.country,
            lat,
            lon

        };

        displayCurrentWeather(currentWeather);

        displayHourlyForecast(currentForecast);

        displayDailyForecast(
            currentForecast,
            currentWeather.timezone
        );

        citySearch.value = "";

        renderFavorites();

    } catch (error) {

        showError(error.message);

    } finally {

        showLoading(false);

    }

}


/* 18. CITY SEARCH EVENT */

searchForm.addEventListener("submit", async event => {

    event.preventDefault();

    const city = citySearch.value.trim();

    if (!city) {

        showError("Please enter a city name.");

        return;

    }

    clearError();

    showLoading(true);

    try {

        const location = await searchCity(city);

        currentCity = location;

        const results = await Promise.all([

            getCurrentWeather(location.lat, location.lon),

            getWeatherForecast(location.lat, location.lon)

        ]);

        currentWeather = results[0];

        currentForecast = results[1];

        displayCurrentWeather(currentWeather);

        displayHourlyForecast(currentForecast);

        displayDailyForecast(
            currentForecast,
            currentWeather.timezone
        );

        renderFavorites();

    } catch (error) {

        showError(error.message);

    } finally {

        showLoading(false);

    }

});


/* 19. TEMPERATURE UNIT SWITCHING */

document.querySelectorAll(".unit-button").forEach(button => {

    button.addEventListener("click", () => {

        const selectedUnit = button.dataset.unit;

        if (selectedUnit === currentUnit) return;

        currentUnit = selectedUnit;

        localStorage.setItem(
            STORAGE_KEYS.unit,
            currentUnit
        );

        document.querySelectorAll(".unit-button").forEach(item => {

            item.classList.toggle(
                "active",
                item.dataset.unit === currentUnit
            );

        });

        if (currentWeather) {

            displayCurrentWeather(currentWeather);

            displayHourlyForecast(currentForecast);

            displayDailyForecast(
                currentForecast,
                currentWeather.timezone
            );

        }

        renderFavorites();

    });

});


/* 20. FAVOURITE CITIES */

function isFavorite(place) {

    return favoriteCities.some(city =>
        Math.abs(city.lat - place.lat) < 0.01 &&
        Math.abs(city.lon - place.lon) < 0.01
    );

}

function updateFavoriteButton() {

    if (!currentCity || !currentWeather) return;

    const saved = isFavorite(currentCity);

    favoriteButton.textContent = saved ? "★" : "☆";

    favoriteButton.classList.toggle(
        "is-favorite",
        saved
    );

}

favoriteButton.addEventListener("click", () => {

    if (!currentCity || !currentWeather) {

        showToast("Search for a city first.");

        return;

    }

    if (isFavorite(currentCity)) {

        favoriteCities = favoriteCities.filter(city =>
            !(Math.abs(city.lat - currentCity.lat) < 0.01 &&
              Math.abs(city.lon - currentCity.lon) < 0.01)
        );

        showToast("City removed from favourites.");

    } else {

        favoriteCities.push({

            name: currentWeather.name,
            country: currentWeather.sys.country,
            lat: currentCity.lat,
            lon: currentCity.lon

        });

        showToast("City added to favourites.");

    }

    saveFavorites();

    updateFavoriteButton();

    renderFavorites();

});


function saveFavorites() {

    localStorage.setItem(
        STORAGE_KEYS.favorites,
        JSON.stringify(favoriteCities)
    );

}


function renderFavorites() {

    favoriteContainer.innerHTML = "";

    if (!favoriteCities.length) {

        favoriteContainer.innerHTML =
            '<p class="empty-state">No favourite cities saved yet.</p>';

        return;

    }

    favoriteCities.forEach((city, index) => {

        const card = document.createElement("article");

        card.className = "favorite-city";

        const openButton = document.createElement("button");

        openButton.type = "button";

        openButton.textContent =
            `${city.name}, ${city.country}`;

        openButton.addEventListener("click", () => {

            loadWeather(city.lat, city.lon, city);

        });

        const removeButton = document.createElement("button");

        removeButton.type = "button";

        removeButton.className = "remove";

        removeButton.textContent = "×";

        removeButton.setAttribute(
            "aria-label",
            `Remove ${city.name}`
        );

        removeButton.addEventListener("click", () => {

            favoriteCities.splice(index, 1);

            saveFavorites();

            renderFavorites();

            updateFavoriteButton();

            showToast("Favourite removed.");

        });

        card.append(openButton, removeButton);

        favoriteContainer.appendChild(card);

    });

}


/* 21. AUTOMATIC LOCATION DETECTION */

document.getElementById("location-button")
    .addEventListener("click", () => {

        if (!navigator.geolocation) {

            showError(
                "Geolocation is not supported by this browser."
            );

            return;

        }

        clearError();

        showLoading(true);

        navigator.geolocation.getCurrentPosition(

            async position => {

                await loadWeather(
                    position.coords.latitude,
                    position.coords.longitude
                );

            },

            error => {

                const messages = {

                    1: "Location permission denied.",

                    2: "Unable to determine your location.",

                    3: "Location request timed out."

                };

                showError(
                    messages[error.code] ||
                    "Unable to access your location."
                );

                showLoading(false);

            },

            {
                enableHighAccuracy: false,
                timeout: 12000,
                maximumAge: 300000
            }

        );

    });


/* 22. APPLICATION INITIALIZATION */

function initializeApp() {

    document.getElementById("current-date").textContent =
        new Date().toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("footer-year").textContent =
        new Date().getFullYear();

    document.querySelectorAll(".unit-button").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.unit === currentUnit
        );

    });

    renderFavorites();

}

initializeApp();

/* END OF SKYCAST APPLICATION */
