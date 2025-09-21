class WeatherApp {
    constructor() {
        this.apiUrls = {
            geocoding: "https://geocoding-api.open-meteo.com/v1/search",
            weather: "https://api.open-meteo.com/v1/forecast"
        };
        
        this.weatherCodes = {
            "0": { "description": "Clear sky", "icon": "☀️" },
            "1": { "description": "Mainly clear", "icon": "🌤️" },
            "2": { "description": "Partly cloudy", "icon": "⛅" },
            "3": { "description": "Overcast", "icon": "☁️" },
            "45": { "description": "Fog", "icon": "🌫️" },
            "48": { "description": "Depositing rime fog", "icon": "🌫️" },
            "51": { "description": "Light drizzle", "icon": "🌦️" },
            "53": { "description": "Moderate drizzle", "icon": "🌦️" },
            "55": { "description": "Dense drizzle", "icon": "🌦️" },
            "56": { "description": "Light freezing drizzle", "icon": "🌧️" },
            "57": { "description": "Dense freezing drizzle", "icon": "🌧️" },
            "61": { "description": "Slight rain", "icon": "🌧️" },
            "63": { "description": "Moderate rain", "icon": "🌧️" },
            "65": { "description": "Heavy rain", "icon": "⛈️" },
            "66": { "description": "Light freezing rain", "icon": "🌧️" },
            "67": { "description": "Heavy freezing rain", "icon": "🌧️" },
            "71": { "description": "Slight snow fall", "icon": "🌨️" },
            "73": { "description": "Moderate snow fall", "icon": "❄️" },
            "75": { "description": "Heavy snow fall", "icon": "❄️" },
            "77": { "description": "Snow grains", "icon": "❄️" },
            "80": { "description": "Slight rain showers", "icon": "🌦️" },
            "81": { "description": "Moderate rain showers", "icon": "🌧️" },
            "82": { "description": "Violent rain showers", "icon": "⛈️" },
            "85": { "description": "Slight snow showers", "icon": "🌨️" },
            "86": { "description": "Heavy snow showers", "icon": "❄️" },
            "95": { "description": "Thunderstorm", "icon": "⛈️" },
            "96": { "description": "Thunderstorm with slight hail", "icon": "⛈️" },
            "99": { "description": "Thunderstorm with heavy hail", "icon": "⛈️" }
        };

        this.searchHistoryData = [];
        this.maxHistoryItems = 5;
        this.isSearching = false;

        this.initializeElements();
        this.attachEventListeners();
        this.loadDefaultWeather();
    }

    initializeElements() {
        this.cityInput = document.getElementById('cityInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.loadingIndicator = document.getElementById('loadingIndicator');
        this.errorMessage = document.getElementById('errorMessage');
        this.errorText = document.getElementById('errorText');
        this.weatherDisplay = document.getElementById('weatherDisplay');
        this.searchHistoryEl = document.getElementById('searchHistory');
        this.historyList = document.getElementById('historyList');
        
        // Weather display elements
        this.cityName = document.getElementById('cityName');
        this.countryName = document.getElementById('countryName');
        this.temperature = document.getElementById('temperature');
        this.weatherIcon = document.getElementById('weatherIcon');
        this.weatherDescription = document.getElementById('weatherDescription');
        this.feelsLike = document.getElementById('feelsLike');
        this.humidity = document.getElementById('humidity');
        this.windSpeed = document.getElementById('windSpeed');
        this.pressure = document.getElementById('pressure');

        console.log('Elements initialized:', {
            cityInput: !!this.cityInput,
            searchBtn: !!this.searchBtn,
            loadingIndicator: !!this.loadingIndicator
        });
    }

    attachEventListeners() {
        if (this.searchBtn) {
            this.searchBtn.addEventListener('click', (e) => {
                e.preventDefault();
                console.log('Search button clicked');
                this.handleSearch();
            });
        }

        if (this.cityInput) {
            this.cityInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    console.log('Enter key pressed');
                    this.handleSearch();
                }
            });

            this.cityInput.addEventListener('focus', () => {
                console.log('Input focused');
                if (this.searchHistoryData.length > 0) {
                    this.showSearchHistory();
                }
            });

            this.cityInput.addEventListener('blur', (e) => {
                setTimeout(() => {
                    if (!this.searchHistoryEl.contains(e.relatedTarget)) {
                        this.hideSearchHistory();
                    }
                }, 200);
            });

            this.cityInput.addEventListener('input', (e) => {
                console.log('Input value:', e.target.value);
            });
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.hideSearchHistory();
            }
        });

        console.log('Event listeners attached');
    }

    async loadDefaultWeather() {
        console.log('Loading default weather for London...');
        await this.searchWeather('London');
    }

    async handleSearch() {
        if (this.isSearching) {
            console.log('Search already in progress');
            return;
        }

        const city = this.cityInput ? this.cityInput.value.trim() : '';
        console.log('Handle search called with city:', city);
        
        if (!city) {
            this.showError('Please enter a city name');
            return;
        }

        await this.searchWeather(city);
    }

    async searchWeather(cityName) {
        if (this.isSearching) {
            return;
        }

        this.isSearching = true;
        console.log('Searching weather for:', cityName);

        try {
            this.hideError();
            this.hideWeatherDisplay();
            this.hideSearchHistory();
            this.showLoading();

            // Step 1: Get coordinates from city name
            console.log('Getting coordinates...');
            const coordinates = await this.getCoordinates(cityName);
            console.log('Coordinates received:', coordinates);
            
            // Step 2: Get weather data using coordinates
            console.log('Getting weather data...');
            const weatherData = await this.getWeatherData(coordinates);
            console.log('Weather data received:', weatherData);
            
            // Step 3: Display weather information
            console.log('Displaying weather...');
            this.displayWeather(weatherData, coordinates);
            
            // Step 4: Add to search history
            this.addToSearchHistory(coordinates.name, coordinates.country);
            
        } catch (error) {
            console.error('Weather search error:', error);
            this.showError(error.message);
            this.showWeatherDisplay(); // Show previous data if available
        } finally {
            this.hideLoading();
            this.isSearching = false;
        }
    }

    async getCoordinates(cityName) {
        const url = `${this.apiUrls.geocoding}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;
        console.log('Geocoding URL:', url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to fetch location data. Please check your internet connection.');
        }

        const data = await response.json();
        console.log('Geocoding response:', data);
        
        if (!data.results || data.results.length === 0) {
            throw new Error(`City "${cityName}" not found. Please check the spelling and try again.`);
        }

        const location = data.results[0];
        return {
            name: location.name,
            country: location.country,
            latitude: location.latitude,
            longitude: location.longitude
        };
    }

    async getWeatherData(coordinates) {
        const params = new URLSearchParams({
            latitude: coordinates.latitude,
            longitude: coordinates.longitude,
            current: 'temperature_2m,relative_humidity_2m,wind_speed_10m,surface_pressure,weather_code,apparent_temperature',
            timezone: 'auto'
        });

        const url = `${this.apiUrls.weather}?${params}`;
        console.log('Weather API URL:', url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Failed to fetch weather data. Please try again later.');
        }

        const data = await response.json();
        console.log('Weather API response:', data);
        
        if (!data.current) {
            throw new Error('Invalid weather data received. Please try again.');
        }

        return {
            temperature: Math.round(data.current.temperature_2m),
            humidity: data.current.relative_humidity_2m,
            windSpeed: Math.round(data.current.wind_speed_10m),
            pressure: Math.round(data.current.surface_pressure),
            weatherCode: data.current.weather_code,
            feelsLike: Math.round(data.current.apparent_temperature)
        };
    }

    displayWeather(weatherData, coordinates) {
        console.log('Displaying weather:', weatherData, coordinates);

        // Update location
        if (this.cityName) this.cityName.textContent = coordinates.name;
        if (this.countryName) this.countryName.textContent = coordinates.country;

        // Update main weather info
        if (this.temperature) this.temperature.textContent = weatherData.temperature;
        
        const weatherInfo = this.weatherCodes[weatherData.weatherCode.toString()] || 
                           { description: 'Unknown', icon: '🌤️' };
        
        if (this.weatherIcon) this.weatherIcon.textContent = weatherInfo.icon;
        if (this.weatherDescription) this.weatherDescription.textContent = weatherInfo.description;

        // Update weather details
        if (this.feelsLike) this.feelsLike.textContent = `${weatherData.feelsLike}°C`;
        if (this.humidity) this.humidity.textContent = `${weatherData.humidity}%`;
        if (this.windSpeed) this.windSpeed.textContent = `${weatherData.windSpeed} km/h`;
        if (this.pressure) this.pressure.textContent = `${weatherData.pressure} hPa`;

        this.showWeatherDisplay();
    }

    addToSearchHistory(cityName, country) {
        const searchItem = `${cityName}, ${country}`;
        console.log('Adding to search history:', searchItem);
        
        // Remove if already exists
        this.searchHistoryData = this.searchHistoryData.filter(item => item !== searchItem);
        
        // Add to beginning
        this.searchHistoryData.unshift(searchItem);
        
        // Keep only max items
        this.searchHistoryData = this.searchHistoryData.slice(0, this.maxHistoryItems);
        
        this.updateSearchHistoryDisplay();
    }

    updateSearchHistoryDisplay() {
        if (!this.historyList) return;

        this.historyList.innerHTML = '';
        console.log('Updating search history display:', this.searchHistoryData);
        
        this.searchHistoryData.forEach(item => {
            const historyItem = document.createElement('div');
            historyItem.className = 'search-history__item';
            historyItem.textContent = item;
            historyItem.tabIndex = 0;
            
            historyItem.addEventListener('click', () => {
                const cityName = item.split(',')[0].trim();
                if (this.cityInput) this.cityInput.value = cityName;
                this.hideSearchHistory();
                this.searchWeather(cityName);
            });

            historyItem.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    const cityName = item.split(',')[0].trim();
                    if (this.cityInput) this.cityInput.value = cityName;
                    this.hideSearchHistory();
                    this.searchWeather(cityName);
                }
            });
            
            this.historyList.appendChild(historyItem);
        });
    }

    showSearchHistory() {
        console.log('Showing search history');
        if (this.searchHistoryData.length > 0 && this.searchHistoryEl) {
            this.searchHistoryEl.classList.remove('hidden');
        }
    }

    hideSearchHistory() {
        console.log('Hiding search history');
        if (this.searchHistoryEl) {
            this.searchHistoryEl.classList.add('hidden');
        }
    }

    showLoading() {
        console.log('Showing loading');
        if (this.loadingIndicator) {
            this.loadingIndicator.classList.remove('hidden');
        }
    }

    hideLoading() {
        console.log('Hiding loading');
        if (this.loadingIndicator) {
            this.loadingIndicator.classList.add('hidden');
        }
    }

    showError(message) {
        console.log('Showing error:', message);
        if (this.errorText) this.errorText.textContent = message;
        if (this.errorMessage) this.errorMessage.classList.remove('hidden');
    }

    hideError() {
        console.log('Hiding error');
        if (this.errorMessage) this.errorMessage.classList.add('hidden');
    }

    showWeatherDisplay() {
        console.log('Showing weather display');
        if (this.weatherDisplay) {
            this.weatherDisplay.classList.remove('hidden');
        }
    }

    hideWeatherDisplay() {
        console.log('Hiding weather display');
        if (this.weatherDisplay) {
            this.weatherDisplay.classList.add('hidden');
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing WeatherApp');
    try {
        window.weatherApp = new WeatherApp();
        console.log('WeatherApp initialized successfully');
    } catch (error) {
        console.error('Failed to initialize WeatherApp:', error);
    }
});