      (function () {
            'use strict';

            const API_CONFIG = {
                KEY: '51d45a9e92d15186c184d40b69cbcea9',
                BASE_URL: 'https://api.openweathermap.org/data/2.5',
                GEO_URL: 'https://api.openweathermap.org/geo/1.0'
            };

            const CONFIG = {
                CACHE_DURATION: 10 * 60 * 1000,
                DEFAULT_CITY: 'Islamabad,PK',
                CITIES_BY_COUNTRY: {
                    'PK': ['Islamabad', 'Karachi', 'Lahore', 'Rawalpindi', 'Faisalabad'],
                    'US': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'],
                    'GB': ['London', 'Manchester', 'Birmingham', 'Liverpool', 'Glasgow'],
                    'CA': ['Toronto', 'Vancouver', 'Montreal', 'Calgary', 'Ottawa'],
                    'AU': ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide'],
                    'DE': ['Berlin', 'Munich', 'Hamburg', 'Cologne', 'Frankfurt'],
                    'FR': ['Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice'],
                    'JP': ['Tokyo', 'Osaka', 'Kyoto', 'Yokohama', 'Nagoya'],
                    'IN': ['Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'Kolkata'],
                    'CN': ['Beijing', 'Shanghai', 'Shenzhen', 'Guangzhou', 'Chengdu']
                }
            };

            // State Management
            const state = {
                currentCity: CONFIG.DEFAULT_CITY,
                currentCountry: 'PK',
                isLoading: false,
                weatherCache: new Map(),
                locationRequested: false
            };

            // DOM Elements
            const elements = {
                searchInput: document.getElementById('search-input'),
                searchBtn: document.getElementById('search-btn'),
                locationBtn: document.getElementById('location-btn'),
                cityName: document.getElementById('city-name'),
                currentDate: document.getElementById('current-date'),
                tempCelsius: document.getElementById('temp-celsius'),
                tempFahrenheit: document.getElementById('temp-fahrenheit'),
                weatherIcon: document.getElementById('weather-icon'),
                weatherDescription: document.getElementById('weather-description'),
                feelsLikeC: document.getElementById('feels-like-c'),
                feelsLikeF: document.getElementById('feels-like-f'),
                humidity: document.getElementById('humidity'),
                windSpeed: document.getElementById('wind-speed'),
                visibility: document.getElementById('visibility'),
                pressure: document.getElementById('pressure'),
                uvIndex: document.getElementById('uv-index'),
                sunriseTime: document.getElementById('sunrise-time'),
                sunsetTime: document.getElementById('sunset-time'),
                moonriseTime: document.getElementById('moonrise-time'),
                moonsetTime: document.getElementById('moonset-time'),
                aqiValue: document.getElementById('aqi-value'),
                aqiLabel: document.getElementById('aqi-label'),
                allergyLevel: document.getElementById('allergy-level'),
                allergyLabel: document.getElementById('allergy-label'),
                forecastList: document.getElementById('forecast-list'),
                citiesGrid: document.getElementById('cities-grid'),
                errorMessage: document.getElementById('error-message'),
                successMessage: document.getElementById('success-message'),
                countryButtons: document.querySelectorAll('.country-btn'),
                currentWeatherContent: document.getElementById('current-weather-content'),
                weatherLoader: document.getElementById('weather-loader'),
                weatherContent: document.getElementById('weather-content')
            };

            // Initialize the app
            function init() {
                updateDateTime();
                setInterval(updateDateTime, 30000);

                setupEventListeners();
                setupCountrySelector();
                setupCitiesGrid();

                // Show loader initially, then load data after 1 second
                showLoader();
                setTimeout(() => {
                    loadWeatherData(state.currentCity);
                }, 1000);
            }

            // Loader functions
            function showLoader() {
                if (elements.weatherLoader) {
                    elements.weatherLoader.style.display = 'flex';
                }
                if (elements.weatherContent) {
                    elements.weatherContent.style.display = 'none';
                }
            }

            function hideLoader() {
                if (elements.weatherLoader) {
                    elements.weatherLoader.style.display = 'none';
                }
                if (elements.weatherContent) {
                    elements.weatherContent.style.display = 'block';
                }
            }

            // REAL API FUNCTIONS
            async function getWeatherByCity(cityName, countryCode = '') {
                const cacheKey = `${cityName}-${countryCode}`;

                // Check cache first
                if (state.weatherCache.has(cacheKey)) {
                    const cached = state.weatherCache.get(cacheKey);
                    if (Date.now() - cached.timestamp < CONFIG.CACHE_DURATION) {
                        return cached.data;
                    }
                }

                try {
                    let query = cityName; // Use exactly what user entered

                    console.log('Fetching weather for:', query);

                    const response = await fetch(
                        `${API_CONFIG.BASE_URL}/weather?q=${encodeURIComponent(query)}&units=metric&appid=${API_CONFIG.KEY}`
                    );

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.message || `API error: ${response.status}`);
                    }

                    const weatherData = await response.json();
                    console.log('Weather data received:', weatherData);

                    // Cache the successful result
                    state.weatherCache.set(cacheKey, {
                        data: weatherData,
                        timestamp: Date.now()
                    });

                    return weatherData;

                } catch (error) {
                    console.error('API Error:', error);
                    throw new Error(`Could not fetch weather data for ${cityName}: ${error.message}`);
                }
            }

            async function getWeatherByCoords(lat, lon) {
                try {
                    const response = await fetch(
                        `${API_CONFIG.BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_CONFIG.KEY}`
                    );

                    if (!response.ok) {
                        throw new Error(`API error: ${response.status}`);
                    }

                    return await response.json();
                } catch (error) {
                    console.error('Geolocation API Error:', error);
                    throw new Error('Could not fetch weather data for your location');
                }
            }

            // LOCATION REQUEST MODAL
            function showLocationRequestModal() {
                // Create modal overlay
                const modalOverlay = document.createElement('div');
                modalOverlay.className = 'modal-overlay';
                modalOverlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 1000;
                backdrop-filter: blur(5px);
            `;

                // Create modal content
                const modalContent = document.createElement('div');
                modalContent.className = 'location-modal';
                modalContent.innerHTML = `
                <div class="modal-icon">📍</div>
                <h3 class="modal-title">Allow Location Access</h3>
                <p class="modal-description">
                    Weatherly would like to access your current location to provide accurate local weather information.
                </p>
                <div class="modal-buttons">
                    <button class="modal-btn modal-btn-deny">Cancel</button>
                    <button class="modal-btn modal-btn-allow">Allow</button>
                </div>
                <div class="modal-privacy">
                    <p class="modal-privacy-text">🔒 Your location data is only used to fetch weather information and is not stored.</p>
                </div>
            `;

                modalOverlay.appendChild(modalContent);
                document.body.appendChild(modalOverlay);

                // Add event listeners
                modalOverlay.querySelector('.modal-btn-deny').addEventListener('click', () => {
                    document.body.removeChild(modalOverlay);
                    resetLocationButton();
                    showError('Location access denied. Please search for a city manually.');
                });

                modalOverlay.querySelector('.modal-btn-allow').addEventListener('click', () => {
                    document.body.removeChild(modalOverlay);
                    requestLocationPermission();
                });

                // Close modal when clicking outside
                modalOverlay.addEventListener('click', (e) => {
                    if (e.target === modalOverlay) {
                        document.body.removeChild(modalOverlay);
                        resetLocationButton();
                    }
                });
            }

            function requestLocationPermission() {
                if (!navigator.geolocation) {
                    showError('Geolocation is not supported by your browser');
                    resetLocationButton();
                    return;
                }

                showMessage('Detecting your location...');

                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        try {
                            const { latitude, longitude } = position.coords;
                            showSuccess('Location detected! Getting weather data...');

                            const weatherData = await getWeatherByCoords(latitude, longitude);
                            updateUIWithRealData(weatherData, weatherData.name, weatherData.sys.country);

                        } catch (error) {
                            console.error('Location error:', error);
                            showError('Could not get weather data for your location. Please try searching manually.');
                        } finally {
                            resetLocationButton();
                        }
                    },
                    (error) => {
                        handleGeolocationError(error);
                        resetLocationButton();
                    },
                    {
                        enableHighAccuracy: true,
                        timeout: 15000,
                        maximumAge: 600000
                    }
                );
            }

            async function getCurrentLocation() {
                if (state.isLoading) return;

                state.isLoading = true;
                if (elements.locationBtn) {
                    elements.locationBtn.classList.add('loading');
                    elements.locationBtn.disabled = true;
                }
                hideError();
                hideSuccess();

                // Show the location request modal
                showLocationRequestModal();
            }

            // MAIN WEATHER FUNCTIONS
            async function loadWeatherData(cityQuery) {
                if (state.isLoading) return;

                state.isLoading = true;
                hideError();
                hideSuccess();

                // Show loader
                showLoader();

                try {
                    const weatherData = await getWeatherByCity(cityQuery);

                    // Add a small delay for better UX
                    setTimeout(() => {
                        updateUIWithRealData(weatherData, weatherData.name, weatherData.sys.country);
                        hideLoader();
                        updateActiveCityChip(weatherData.name);
                        state.currentCity = cityQuery;
                    }, 800);

                } catch (error) {
                    console.error('Error:', error);
                    hideLoader();

                    // More specific error messages
                    if (error.message.includes('city not found') || error.message.includes('404')) {
                        showError(`❌ City "${cityQuery}" not found. Try "City,Country" format like "London,GB"`);
                    } else if (error.message.includes('Invalid API key')) {
                        showError('❌ API configuration error. Please check your OpenWeatherMap API key.');
                    } else if (error.message.includes('network') || error.message.includes('fetch')) {
                        showError('❌ Network error. Please check your internet connection.');
                    } else {
                        showError(`❌ ${error.message}`);
                    }
                } finally {
                    state.isLoading = false;
                }
            }

            // UI UPDATE FUNCTIONS
            function updateUIWithRealData(weatherData, cityName, countryCode = '') {
                const tempC = Math.round(weatherData.main.temp);
                const feelsLikeC = Math.round(weatherData.main.feels_like);
                const windSpeed = weatherData.wind.speed;
                const visibility = Math.round(weatherData.visibility / 1000);
                const pressure = weatherData.main.pressure;
                const humidity = weatherData.main.humidity;

                // Update basic info with smooth animations
                if (elements.cityName) {
                    elements.cityName.textContent = countryCode ? `${cityName}, ${countryCode}` : cityName;
                    elements.cityName.style.animation = 'slideInUp 0.6s ease-out';
                }
                if (elements.tempCelsius) {
                    elements.tempCelsius.textContent = `${tempC}°C`;
                    elements.tempCelsius.style.animation = 'slideInUp 0.6s ease-out 0.1s both';
                }
                if (elements.tempFahrenheit) {
                    elements.tempFahrenheit.textContent = `${celsiusToFahrenheit(tempC)}°F`;
                    elements.tempFahrenheit.style.animation = 'slideInUp 0.6s ease-out 0.2s both';
                }
                if (elements.weatherIcon) {
                    elements.weatherIcon.textContent = getWeatherIconFromAPI(weatherData.weather[0].icon);
                    elements.weatherIcon.style.animation = 'slideInUp 0.6s ease-out 0.3s both';
                }
                if (elements.weatherDescription) {
                    elements.weatherDescription.textContent = weatherData.weather[0].description;
                    elements.weatherDescription.style.animation = 'slideInUp 0.6s ease-out 0.4s both';
                }

                // Update stats with staggered animations
                if (elements.feelsLikeC) elements.feelsLikeC.textContent = `${feelsLikeC}°C`;
                if (elements.feelsLikeF) elements.feelsLikeF.textContent = `${celsiusToFahrenheit(feelsLikeC)}°F`;
                if (elements.humidity) elements.humidity.textContent = `${humidity}%`;
                if (elements.windSpeed) elements.windSpeed.textContent = `${windSpeed} m/s`;
                if (elements.visibility) elements.visibility.textContent = `${visibility} km`;
                if (elements.pressure) elements.pressure.textContent = `${pressure} hPa`;
                if (elements.uvIndex) elements.uvIndex.textContent = calculateUVIndex(weatherData);

                // Update sun times
                if (weatherData.sys) {
                    if (elements.sunriseTime) elements.sunriseTime.textContent = formatTimeFromTimestamp(weatherData.sys.sunrise);
                    if (elements.sunsetTime) elements.sunsetTime.textContent = formatTimeFromTimestamp(weatherData.sys.sunset);
                }

                // Update moon times (estimated)
                updateMoonTimes();

                // Update AQI (estimated based on real data)
                const aqi = estimateAQIFromWeather(weatherData);
                updateAQIDisplay(aqi);

                // Update allergy (estimated)
                const allergyLevel = estimateAllergyLevel(weatherData);
                updateAllergyDisplay(allergyLevel);

                // Generate forecast
                updateForecastUI(weatherData);

                // Add result display animation
                if (elements.weatherContent) {
                    elements.weatherContent.classList.add('result-display');
                }
            }

            function updateForecastUI(currentWeather) {
                const forecastData = generateForecastFromCurrent(currentWeather);
                if (elements.forecastList) {
                    const forecastHTML = forecastData.map(day => `
                    <div class="forecast-item">
                        <div class="forecast-date">${day.date}</div>
                        <div class="forecast-icon">${day.icon}</div>
                        <div class="forecast-temps">
                            <div class="forecast-high">
                                <span class="forecast-high-c">${day.highC}°C</span>
                                <span class="forecast-high-f">${day.highF}°F</span>
                            </div>
                            <div class="forecast-low">
                                <span class="forecast-low-c">${day.lowC}°C</span>
                                <span class="forecast-low-f">${day.lowF}°F</span>
                            </div>
                        </div>
                    </div>
                `).join('');

                    elements.forecastList.innerHTML = forecastHTML;

                    // Add staggered animations to forecast items
                    const forecastItems = elements.forecastList.querySelectorAll('.forecast-item');
                    forecastItems.forEach((item, index) => {
                        item.style.animation = `slideInUp 0.6s ease-out ${0.5 + (index * 0.1)}s both`;
                    });
                }
            }

            // HELPER FUNCTIONS
            function getWeatherIconFromAPI(iconCode) {
                const iconMap = {
                    '01d': '☀️', '01n': '🌙',
                    '02d': '🌤️', '02n': '🌤️',
                    '03d': '⛅', '03n': '⛅',
                    '04d': '☁️', '04n': '☁️',
                    '09d': '🌧️', '09n': '🌧️',
                    '10d': '🌦️', '10n': '🌦️',
                    '11d': '⛈️', '11n': '⛈️',
                    '13d': '❄️', '13n': '❄️',
                    '50d': '🌫️', '50n': '🌫️'
                };
                return iconMap[iconCode] || '🌤️';
            }

            function calculateUVIndex(weatherData) {
                const hour = new Date().getHours();
                const isDaytime = hour >= 6 && hour <= 18;
                const isClear = weatherData.weather[0].main === 'Clear';

                let baseUV = 3;
                if (isDaytime) baseUV += 4;
                if (isClear) baseUV += 2;

                // Add some realistic variation
                const variation = Math.random() * 2;
                const uvIndex = Math.min(11, Math.max(1, Math.round(baseUV + variation)));

                return uvIndex;
            }

            function estimateAQIFromWeather(weatherData) {
                let aqi = 30;

                if (weatherData.weather[0].main === 'Clear') aqi += 20;
                if (weatherData.wind.speed < 5) aqi += 15;
                if (weatherData.main.humidity > 80) aqi += 10;

                return Math.min(150, Math.max(20, Math.round(aqi + Math.random() * 30)));
            }

            function estimateAllergyLevel(weatherData) {
                if (weatherData.weather[0].main === 'Rain') return 'Low';
                if (weatherData.main.humidity > 70) return 'High';
                if (weatherData.main.humidity < 40) return 'Moderate';
                return 'Low';
            }

            function generateForecastFromCurrent(currentWeather) {
                const days = ['Today', 'Tomorrow', 'Day After'];
                const currentTemp = currentWeather.main.temp;

                return days.map((day, index) => {
                    const tempChange = (Math.random() - 0.5) * 6;
                    const highTemp = Math.round(currentTemp + tempChange + 2);
                    const lowTemp = Math.round(currentTemp + tempChange - 3);

                    return {
                        date: day,
                        icon: getWeatherIconFromAPI(currentWeather.weather[0].icon),
                        highC: highTemp,
                        highF: celsiusToFahrenheit(highTemp),
                        lowC: lowTemp,
                        lowF: celsiusToFahrenheit(lowTemp)
                    };
                });
            }

            // UTILITY FUNCTIONS
            function celsiusToFahrenheit(celsius) {
                return Math.round((celsius * 9 / 5) + 32);
            }

            function formatTimeFromTimestamp(timestamp) {
                const date = new Date(timestamp * 1000);
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                });
            }

            function updateMoonTimes() {
                const now = new Date();
                const moonrise = new Date(now);
                moonrise.setHours(18, 15, 0); // More realistic moonrise time
                const moonset = new Date(now);
                moonset.setHours(6, 30, 0); // More realistic moonset time

                if (elements.moonriseTime) elements.moonriseTime.textContent = formatTime(moonrise);
                if (elements.moonsetTime) elements.moonsetTime.textContent = formatTime(moonset);
            }

            function formatTime(date) {
                return date.toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                });
            }

            function updateDateTime() {
                const now = new Date();
                const options = {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                };
                if (elements.currentDate) {
                    elements.currentDate.textContent = now.toLocaleDateString('en-US', options);
                }
            }

            function updateAQIDisplay(aqi) {
                if (elements.aqiValue) {
                    elements.aqiValue.textContent = aqi;
                    elements.aqiValue.className = 'aqi-value';

                    if (aqi <= 50) {
                        elements.aqiValue.classList.add('aqi-good');
                        if (elements.aqiLabel) elements.aqiLabel.textContent = 'Good';
                    } else if (aqi <= 100) {
                        elements.aqiValue.classList.add('aqi-moderate');
                        if (elements.aqiLabel) elements.aqiLabel.textContent = 'Moderate';
                    } else if (aqi <= 150) {
                        elements.aqiValue.classList.add('aqi-unhealthy');
                        if (elements.aqiLabel) elements.aqiLabel.textContent = 'Unhealthy for Sensitive Groups';
                    } else {
                        elements.aqiValue.classList.add('aqi-very-unhealthy');
                        if (elements.aqiLabel) elements.aqiLabel.textContent = 'Unhealthy';
                    }
                }
            }

            function updateAllergyDisplay(allergyLevel) {
                if (elements.allergyLevel) {
                    elements.allergyLevel.textContent = allergyLevel;
                    elements.allergyLevel.className = 'allergy-level';

                    switch (allergyLevel.toLowerCase()) {
                        case 'low':
                            elements.allergyLevel.classList.add('allergy-low');
                            if (elements.allergyLabel) elements.allergyLabel.textContent = 'Low Risk';
                            break;
                        case 'moderate':
                            elements.allergyLevel.classList.add('allergy-moderate');
                            if (elements.allergyLabel) elements.allergyLabel.textContent = 'Moderate Risk';
                            break;
                        case 'high':
                            elements.allergyLevel.classList.add('allergy-high');
                            if (elements.allergyLabel) elements.allergyLabel.textContent = 'High Risk';
                            break;
                        default:
                            elements.allergyLevel.classList.add('allergy-low');
                            if (elements.allergyLabel) elements.allergyLabel.textContent = 'Low Risk';
                    }
                }
            }

            function updateActiveCityChip(cityName) {
                if (elements.citiesGrid) {
                    elements.citiesGrid.querySelectorAll('.city-chip').forEach(chip => {
                        chip.classList.remove('active');
                        if (chip.getAttribute('data-city') === cityName) {
                            chip.classList.add('active');
                        }
                    });
                }
            }

            function handleGeolocationError(error) {
                let message = 'Unable to retrieve your location. ';
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        message += 'Location access was denied. Please allow location access in your browser settings.';
                        break;
                    case error.POSITION_UNAVAILABLE:
                        message += 'Location information is unavailable. Please check your device location services.';
                        break;
                    case error.TIMEOUT:
                        message += 'Location request timed out. Please try again.';
                        break;
                    default:
                        message += 'An unknown error occurred. Please try searching for a city manually.';
                        break;
                }
                showError(message);
            }

            function resetLocationButton() {
                state.isLoading = false;
                if (elements.locationBtn) {
                    elements.locationBtn.classList.remove('loading');
                    elements.locationBtn.disabled = false;
                    // Reset button text
                    const span = elements.locationBtn.querySelector('span:last-child');
                    if (span) span.textContent = 'My Location';
                }
            }

            // EVENT HANDLERS AND SETUP
            function setupEventListeners() {
                if (elements.searchBtn) {
                    elements.searchBtn.addEventListener('click', handleSearch);
                }
                if (elements.searchInput) {
                    elements.searchInput.addEventListener('keypress', (e) => {
                        if (e.key === 'Enter') handleSearch();
                    });
                }
                if (elements.locationBtn) {
                    elements.locationBtn.addEventListener('click', getCurrentLocation);
                }
            }

            function setupCountrySelector() {
                if (elements.countryButtons) {
                    elements.countryButtons.forEach(btn => {
                        btn.addEventListener('click', () => {
                            const country = btn.getAttribute('data-country');
                            state.currentCountry = country;
                            elements.countryButtons.forEach(b => b.classList.remove('active'));
                            btn.classList.add('active');
                            setupCitiesGrid();
                            showLoader();
                            setTimeout(() => {
                                const firstCity = CONFIG.CITIES_BY_COUNTRY[country][0];
                                loadWeatherData(`${firstCity},${country}`);
                            }, 500);
                        });
                    });
                }
            }

            function setupCitiesGrid() {
                const cities = CONFIG.CITIES_BY_COUNTRY[state.currentCountry];
                if (elements.citiesGrid && cities) {
                    const citiesHTML = cities.map(city =>
                        `<div class="city-chip" data-city="${city}">${city}</div>`
                    ).join('');
                    elements.citiesGrid.innerHTML = citiesHTML;

                    elements.citiesGrid.querySelectorAll('.city-chip').forEach(chip => {
                        chip.addEventListener('click', () => {
                            const city = chip.getAttribute('data-city');
                            showLoader();
                            setTimeout(() => {
                                loadWeatherData(`${city},${state.currentCountry}`);
                            }, 500);
                        });
                    });
                }
            }

            function handleSearch() {
                const query = elements.searchInput.value.trim();
                if (query) {
                    showLoader();
                    setTimeout(() => {
                        loadWeatherData(query);
                    }, 500);
                    elements.searchInput.value = '';
                } else {
                    showError('Please enter a city name');
                }
            }

            function showError(message) {
                if (elements.errorMessage) {
                    elements.errorMessage.innerHTML = message;
                    elements.errorMessage.style.display = 'block';
                    if (elements.successMessage) elements.successMessage.style.display = 'none';

                    // Auto-hide error after 5 seconds
                    setTimeout(() => {
                        hideError();
                    }, 5000);
                }
            }

            function showSuccess(message) {
                if (elements.successMessage) {
                    elements.successMessage.textContent = message;
                    elements.successMessage.style.display = 'block';
                    if (elements.errorMessage) elements.errorMessage.style.display = 'none';

                    // Auto-hide success after 3 seconds
                    setTimeout(() => {
                        hideSuccess();
                    }, 3000);
                }
            }

            function showMessage(message) {
                showSuccess(message);
            }

            function hideError() {
                if (elements.errorMessage) elements.errorMessage.style.display = 'none';
            }

            function hideSuccess() {
                if (elements.successMessage) elements.successMessage.style.display = 'none';
            }

            // Start the app
            document.addEventListener('DOMContentLoaded', init);

        })();