import { format, subDays } from 'date-fns';

const WEATHER_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_BASE_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const ARCHIVE_BASE_URL = 'https://archive-api.open-meteo.com/v1/archive';

export interface WeatherData {
  current: any;
  daily: any;
  hourly: any;
  airQuality: any;
}

export const fetchWeatherData = async (lat: number, lon: number, date: Date = new Date()): Promise<WeatherData> => {
  const dateStr = format(date, 'yyyy-MM-dd');
  
  // Weather Forecast API (includes current, daily, hourly)
  const weatherParams = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current: 'temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m',
    hourly: 'temperature_2m,relative_humidity_2m,precipitation,visibility,wind_speed_10m',
    daily: 'temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'auto',
    start_date: dateStr,
    end_date: dateStr,
  });

  // Air Quality API
  const aqParams = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    hourly: 'european_aqi,pm10,pm2_5,carbon_monoxide,carbon_dioxide,nitrogen_dioxide,sulphur_dioxide',
    timezone: 'auto',
    start_date: dateStr,
    end_date: dateStr,
  });

  const [weatherRes, aqRes] = await Promise.all([
    fetch(`${WEATHER_BASE_URL}?${weatherParams.toString()}`),
    fetch(`${AIR_QUALITY_BASE_URL}?${aqParams.toString()}`)
  ]);

  const weatherData = await weatherRes.json();
  const aqData = await aqRes.json();

  return {
    current: weatherData.current,
    daily: weatherData.daily,
    hourly: weatherData.hourly,
    airQuality: aqData.hourly,
  };
};

export const fetchHistoricalData = async (lat: number, lon: number, startDate: Date, endDate: Date) => {
  const startStr = format(startDate, 'yyyy-MM-dd');
  const endStr = format(endDate, 'yyyy-MM-dd');

  const archiveParams = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startStr,
    end_date: endStr,
    daily: 'temperature_2m_max,temperature_2m_min,temperature_2m_mean,sunrise,sunset,precipitation_sum,wind_speed_10m_max,wind_direction_10m_dominant',
    timezone: 'auto',
  });

  // Air Quality Archive (Note: Air quality archive might be limited, using forecast with past_days if needed, but archive API is separate)
  // Actually Open-Meteo Air Quality doesn't have a dedicated archive endpoint in the same way, 
  // but we can try the air-quality endpoint with past dates.
  const aqParams = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    start_date: startStr,
    end_date: endStr,
    hourly: 'pm10,pm2_5',
    timezone: 'auto',
  });

  const [archiveRes, aqRes] = await Promise.all([
    fetch(`${ARCHIVE_BASE_URL}?${archiveParams.toString()}`),
    fetch(`${AIR_QUALITY_BASE_URL}?${aqParams.toString()}`)
  ]);

  const archiveData = await archiveRes.json();
  const aqData = await aqRes.json();

  return {
    daily: archiveData.daily,
    airQuality: aqData.hourly,
  };
};
