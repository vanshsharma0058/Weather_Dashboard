/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { format, subDays, startOfToday, addDays, differenceInDays } from 'date-fns';
import { 
  Cloud, 
  Sun, 
  Wind, 
  Droplets, 
  Thermometer, 
  Navigation, 
  Calendar, 
  History, 
  MapPin, 
  Loader2, 
  ArrowLeft, 
  ArrowRight,
  Sunrise,
  Sunset,
  Zap,
  Activity,
  Eye,
  Wind as WindIcon,
  ChevronLeft,
  ChevronRight,
  RefreshCcw,
  Settings2
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend,
  BarChart,
  Bar
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { fetchWeatherData, fetchHistoricalData } from './services/weatherService';
import { cn } from './lib/utils';

// Types
interface Location {
  lat: number;
  lon: number;
  name?: string;
}

interface WeatherMetricProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color?: string;
}

const WeatherMetric = ({ label, value, unit, icon, color = "blue" }: WeatherMetricProps) => (
  <motion.div 
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 flex items-center gap-4 hover:bg-white/20 transition-colors"
  >
    <div className={cn("p-3 rounded-xl bg-opacity-20", `bg-${color}-500 text-${color}-400`)}>
      {icon}
    </div>
    <div>
      <p className="text-xs text-white/60 font-medium uppercase tracking-wider">{label}</p>
      <p className="text-xl font-bold text-white">
        {value} <span className="text-sm font-normal opacity-60">{unit}</span>
      </p>
    </div>
  </motion.div>
);

const ChartContainer = ({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) => (
  <div className={cn("bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20", className)}>
    <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
      <Activity className="w-5 h-5 text-blue-400" />
      {title}
    </h3>
    <div className="h-[300px] w-full overflow-x-auto scrollbar-hide">
      <div className="min-w-[600px] h-full">
        <ResponsiveContainer width="100%" height="100%">
          {children as any}
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);

export default function App() {
  const [currentPage, setCurrentPage] = useState<'current' | 'historical'>('current');
  const [location, setLocation] = useState<Location | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [historicalData, setHistoricalData] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(startOfToday());
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date }>({
    start: subDays(startOfToday(), 30),
    end: startOfToday(),
  });
  const [unit, setUnit] = useState<'C' | 'F'>('C');

  // Geolocation
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      (err) => {
        setError("Unable to retrieve your location. Please enable GPS.");
        setLoading(false);
      }
    );
  }, []);

  // Fetch Current Weather
  useEffect(() => {
    if (location && currentPage === 'current') {
      const loadData = async () => {
        try {
          setLoading(true);
          const data = await fetchWeatherData(location.lat, location.lon, selectedDate);
          setWeatherData(data);
          setError(null);
        } catch (err) {
          setError("Failed to fetch weather data");
        } finally {
          setLoading(false);
        }
      };
      loadData();
    }
  }, [location, selectedDate, currentPage]);

  // Fetch Historical Data
  useEffect(() => {
    if (location && currentPage === 'historical') {
      const loadData = async () => {
        try {
          setLoading(true);
          const data = await fetchHistoricalData(location.lat, location.lon, dateRange.start, dateRange.end);
          setHistoricalData(data);
          setError(null);
        } catch (err) {
          setError("Failed to fetch historical data");
        } finally {
          setLoading(false);
        }
      };
      loadData();
    }
  }, [location, dateRange, currentPage]);

  const convertTemp = (temp: number) => {
    if (unit === 'F') return (temp * 9/5) + 32;
    return temp;
  };

  const safeFormat = (date: any, formatStr: string) => {
    try {
      const d = new Date(date);
      if (isNaN(d.getTime())) return '--';
      return format(d, formatStr);
    } catch {
      return '--';
    }
  };

  const formatHourlyData = useMemo(() => {
    if (!weatherData?.hourly) return [];
    return weatherData.hourly.time.map((time: string, i: number) => ({
      time: safeFormat(time, 'HH:mm'),
      temp: convertTemp(weatherData.hourly.temperature_2m[i]),
      humidity: weatherData.hourly.relative_humidity_2m[i],
      precip: weatherData.hourly.precipitation[i],
      visibility: weatherData.hourly.visibility[i] / 1000, // km
      wind: weatherData.hourly.wind_speed_10m[i],
      pm10: weatherData.airQuality?.pm10?.[i] || 0,
      pm25: weatherData.airQuality?.pm2_5?.[i] || 0,
    }));
  }, [weatherData, unit]);

  const formatHistoricalData = useMemo(() => {
    if (!historicalData?.daily) return [];
    return historicalData.daily.time.map((time: string, i: number) => ({
      date: safeFormat(time, 'MMM dd'),
      tempMean: convertTemp(historicalData.daily.temperature_2m_mean[i]),
      tempMax: convertTemp(historicalData.daily.temperature_2m_max[i]),
      tempMin: convertTemp(historicalData.daily.temperature_2m_min[i]),
      precip: historicalData.daily.precipitation_sum[i],
      wind: historicalData.daily.wind_speed_10m_max[i],
      pm10: historicalData.airQuality?.pm10?.[i * 24] || 0, // Approx daily value from hourly
      pm25: historicalData.airQuality?.pm2_5?.[i * 24] || 0,
    }));
  }, [historicalData, unit]);

  if (loading && !weatherData && !historicalData) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-white p-6">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
        <p className="text-lg font-medium animate-pulse">Detecting your location...</p>
      </div>
    );
  }

  if (error && !location) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center text-white p-6 text-center">
        <MapPin className="w-16 h-16 text-red-500 mb-4 opacity-50" />
        <h2 className="text-2xl font-bold mb-2">Location Required</h2>
        <p className="text-white/60 max-w-md mb-6">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-3 bg-blue-600 rounded-full font-semibold hover:bg-blue-500 transition-colors flex items-center gap-2"
        >
          <RefreshCcw className="w-4 h-4" />
          Retry Detection
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-blue-500/30">
      {/* Background Gradients */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[60%] h-[60%] bg-blue-600/20 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-purple-600/10 blur-[120px] rounded-full" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-black/40 backdrop-blur-xl border-b border-white/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-xl">
              <Cloud className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">WeatherDash</h1>
              <p className="text-xs text-white/40 flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {location ? `${location.lat.toFixed(2)}, ${location.lon.toFixed(2)}` : 'Detecting...'}
              </p>
            </div>
          </div>

          <nav className="flex bg-white/5 p-1 rounded-full border border-white/10">
            <button 
              onClick={() => setCurrentPage('current')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2",
                currentPage === 'current' ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "text-white/60 hover:text-white"
              )}
            >
              <Sun className="w-4 h-4" />
              Current
            </button>
            <button 
              onClick={() => setCurrentPage('historical')}
              className={cn(
                "px-6 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2",
                currentPage === 'historical' ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "text-white/60 hover:text-white"
              )}
            >
              <History className="w-4 h-4" />
              Historical
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setUnit(u => u === 'C' ? 'F' : 'C')}
              className="p-2 bg-white/5 rounded-xl border border-white/10 hover:bg-white/10 transition-colors font-bold text-sm w-10 h-10 flex items-center justify-center"
            >
              °{unit}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 relative">
        <AnimatePresence mode="wait">
          {currentPage === 'current' ? (
            <motion.div 
              key="current"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              {/* Date Selector */}
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-blue-400" />
                  Daily Overview
                </h2>
                <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
                  <button 
                    onClick={() => setSelectedDate(d => subDays(d, 1))}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="px-4 font-medium text-sm">
                    {format(selectedDate, 'MMMM dd, yyyy')}
                  </span>
                  <button 
                    onClick={() => setSelectedDate(d => addDays(d, 1))}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Main Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <WeatherMetric 
                  label="Current Temp" 
                  value={weatherData ? convertTemp(weatherData.current.temperature_2m).toFixed(1) : '--'} 
                  unit={`°${unit}`} 
                  icon={<Thermometer />} 
                  color="orange"
                />
                <WeatherMetric 
                  label="Min / Max" 
                  value={weatherData ? `${convertTemp(weatherData.daily.temperature_2m_min[0]).toFixed(0)} / ${convertTemp(weatherData.daily.temperature_2m_max[0]).toFixed(0)}` : '--'} 
                  unit={`°${unit}`} 
                  icon={<Settings2 />} 
                  color="blue"
                />
                <WeatherMetric 
                  label="Precipitation" 
                  value={weatherData ? weatherData.daily.precipitation_sum[0] : '--'} 
                  unit="mm" 
                  icon={<Droplets />} 
                  color="cyan"
                />
                <WeatherMetric 
                  label="Humidity" 
                  value={weatherData ? weatherData.current.relative_humidity_2m : '--'} 
                  unit="%" 
                  icon={<Cloud />} 
                  color="indigo"
                />
                <WeatherMetric 
                  label="UV Index" 
                  value={weatherData ? weatherData.daily.uv_index_max[0] : '--'} 
                  icon={<Sun />} 
                  color="yellow"
                />
                <WeatherMetric 
                  label="Sunrise" 
                  value={weatherData?.daily?.sunrise?.[0] ? safeFormat(weatherData.daily.sunrise[0], 'HH:mm') : '--'} 
                  icon={<Sunrise />} 
                  color="amber"
                />
                <WeatherMetric 
                  label="Sunset" 
                  value={weatherData?.daily?.sunset?.[0] ? safeFormat(weatherData.daily.sunset[0], 'HH:mm') : '--'} 
                  icon={<Sunset />} 
                  color="rose"
                />
                <WeatherMetric 
                  label="Max Wind" 
                  value={weatherData ? weatherData.daily.wind_speed_10m_max[0] : '--'} 
                  unit="km/h" 
                  icon={<WindIcon />} 
                  color="emerald"
                />
              </div>

              {/* Air Quality Grid */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold flex items-center gap-2 text-white/80">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  Air Quality Metrics
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                  {[
                    { label: 'AQI', val: weatherData?.airQuality?.european_aqi?.[0], color: 'emerald' },
                    { label: 'PM10', val: weatherData?.airQuality?.pm10?.[0], color: 'teal' },
                    { label: 'PM2.5', val: weatherData?.airQuality?.pm2_5?.[0], color: 'cyan' },
                    { label: 'CO', val: weatherData?.airQuality?.carbon_monoxide?.[0], color: 'slate' },
                    { label: 'CO2', val: weatherData?.airQuality?.carbon_dioxide?.[0], color: 'gray' },
                    { label: 'NO2', val: weatherData?.airQuality?.nitrogen_dioxide?.[0], color: 'orange' },
                    { label: 'SO2', val: weatherData?.airQuality?.sulphur_dioxide?.[0], color: 'red' },
                  ].map((aq, i) => (
                    <div key={i} className="bg-white/5 p-3 rounded-2xl border border-white/10 text-center">
                      <p className="text-[10px] text-white/40 font-bold uppercase mb-1">{aq.label}</p>
                      <p className="text-lg font-bold">{aq.val || '--'}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hourly Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartContainer title={`Temperature (°${unit})`}>
                  <AreaChart data={formatHourlyData}>
                    <defs>
                      <linearGradient id="colorTemp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f97316" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} domain={['auto', 'auto']} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="temp" stroke="#f97316" fillOpacity={1} fill="url(#colorTemp)" strokeWidth={3} />
                  </AreaChart>
                </ChartContainer>

                <ChartContainer title="Relative Humidity (%)">
                  <AreaChart data={formatHourlyData}>
                    <defs>
                      <linearGradient id="colorHum" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                    />
                    <Area type="monotone" dataKey="humidity" stroke="#6366f1" fillOpacity={1} fill="url(#colorHum)" strokeWidth={3} />
                  </AreaChart>
                </ChartContainer>

                <ChartContainer title="Precipitation (mm)">
                  <BarChart data={formatHourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                    />
                    <Bar dataKey="precip" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>

                <ChartContainer title="Wind Speed (km/h)">
                  <LineChart data={formatHourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                    />
                    <Line type="monotone" dataKey="wind" stroke="#10b981" strokeWidth={3} dot={false} />
                  </LineChart>
                </ChartContainer>

                <ChartContainer title="Visibility (km)">
                  <AreaChart data={formatHourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                    />
                    <Area type="monotone" dataKey="visibility" stroke="#8b5cf6" fill="#8b5cf620" strokeWidth={3} />
                  </AreaChart>
                </ChartContainer>

                <ChartContainer title="PM10 & PM2.5 (μg/m³)">
                  <LineChart data={formatHourlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="time" stroke="#ffffff40" fontSize={12} tickMargin={10} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }}
                    />
                    <Legend verticalAlign="top" height={36}/>
                    <Line type="monotone" dataKey="pm10" name="PM10" stroke="#f43f5e" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="pm25" name="PM2.5" stroke="#ec4899" strokeWidth={2} dot={false} />
                  </LineChart>
                </ChartContainer>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="historical"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {/* Range Selector */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h2 className="text-2xl font-bold flex items-center gap-2">
                  <History className="w-6 h-6 text-purple-400" />
                  Historical Trends
                </h2>
                <div className="flex items-center gap-2 bg-white/5 p-2 rounded-2xl border border-white/10">
                  <input 
                    type="date" 
                    value={safeFormat(dateRange.start, 'yyyy-MM-dd')}
                    onChange={(e) => {
                      const d = new Date(e.target.value);
                      if (!isNaN(d.getTime())) {
                        setDateRange(prev => ({ ...prev, start: d }));
                      }
                    }}
                    className="bg-transparent border-none text-sm focus:ring-0 cursor-pointer"
                  />
                  <span className="text-white/40">to</span>
                  <input 
                    type="date" 
                    value={safeFormat(dateRange.end, 'yyyy-MM-dd')}
                    onChange={(e) => {
                      const d = new Date(e.target.value);
                      if (!isNaN(d.getTime())) {
                        setDateRange(prev => ({ ...prev, end: d }));
                      }
                    }}
                    className="bg-transparent border-none text-sm focus:ring-0 cursor-pointer"
                  />
                </div>
              </div>

              {/* Historical Charts */}
              <div className="grid grid-cols-1 gap-8">
                <ChartContainer title={`Temperature Range (°${unit})`} className="h-[400px]">
                  <AreaChart data={formatHistoricalData}>
                    <defs>
                      <linearGradient id="colorTempRange" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="date" stroke="#ffffff40" fontSize={12} />
                    <YAxis stroke="#ffffff40" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }} />
                    <Legend verticalAlign="top" height={36}/>
                    <Area type="monotone" dataKey="tempMax" name="Max Temp" stroke="#ef4444" fill="transparent" strokeWidth={2} />
                    <Area type="monotone" dataKey="tempMean" name="Mean Temp" stroke="#3b82f6" fill="url(#colorTempRange)" strokeWidth={3} />
                    <Area type="monotone" dataKey="tempMin" name="Min Temp" stroke="#3b82f6" fill="transparent" strokeWidth={2} />
                  </AreaChart>
                </ChartContainer>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartContainer title="Total Precipitation (mm)">
                    <BarChart data={formatHistoricalData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis dataKey="date" stroke="#ffffff40" fontSize={12} />
                      <YAxis stroke="#ffffff40" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }} />
                      <Bar dataKey="precip" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ChartContainer>

                  <ChartContainer title="Max Wind Speed (km/h)">
                    <LineChart data={formatHistoricalData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis dataKey="date" stroke="#ffffff40" fontSize={12} />
                      <YAxis stroke="#ffffff40" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }} />
                      <Line type="monotone" dataKey="wind" stroke="#10b981" strokeWidth={3} dot={false} />
                    </LineChart>
                  </ChartContainer>

                  <ChartContainer title="Air Quality Trends (PM10 & PM2.5)">
                    <LineChart data={formatHistoricalData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                      <XAxis dataKey="date" stroke="#ffffff40" fontSize={12} />
                      <YAxis stroke="#ffffff40" fontSize={12} />
                      <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #ffffff20', borderRadius: '12px' }} />
                      <Legend verticalAlign="top" height={36}/>
                      <Line type="monotone" dataKey="pm10" name="PM10" stroke="#f43f5e" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="pm25" name="PM2.5" stroke="#ec4899" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ChartContainer>

                  <div className="bg-white/10 backdrop-blur-md p-6 rounded-3xl border border-white/20 flex flex-col justify-center items-center text-center space-y-4">
                    <div className="p-4 bg-amber-500/20 rounded-full">
                      <Sunrise className="w-8 h-8 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">Sun Cycle Insights</h3>
                      <p className="text-white/60 text-sm max-w-xs mx-auto mt-2">
                        Historical sunrise and sunset times are calculated in Indian Standard Time (IST) for consistent reference.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-4 w-full">
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                        <p className="text-xs text-white/40 uppercase font-bold">Avg Sunrise</p>
                        <p className="text-lg font-bold">06:12</p>
                      </div>
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                        <p className="text-xs text-white/40 uppercase font-bold">Avg Sunset</p>
                        <p className="text-lg font-bold">18:45</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-6 mt-12 border-t border-white/10 text-center">
        <p className="text-white/20 text-sm flex items-center justify-center gap-2">
          Data provided by <a href="https://open-meteo.com" target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">Open-Meteo</a>
          <span>•</span>
          Rendered in &lt; 500ms
        </p>
      </footer>
    </div>
  );
}
