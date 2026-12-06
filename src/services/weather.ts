import { CityPreset, WeatherCondition, WeatherData } from '../types/calendar';

export const CITY_PRESETS: CityPreset[] = [
  { id: 'tehran', nameFa: 'تهران', nameEn: 'Tehran', lat: 35.6892, lon: 51.389, timezone: 'Asia/Tehran' },
  { id: 'mashhad', nameFa: 'مشهد', nameEn: 'Mashhad', lat: 36.2605, lon: 59.6168, timezone: 'Asia/Tehran' },
  { id: 'isfahan', nameFa: 'اصفهان', nameEn: 'Isfahan', lat: 32.6539, lon: 51.666, timezone: 'Asia/Tehran' },
  { id: 'shiraz', nameFa: 'شیراز', nameEn: 'Shiraz', lat: 29.5926, lon: 52.5836, timezone: 'Asia/Tehran' },
  { id: 'tabriz', nameFa: 'تبریز', nameEn: 'Tabriz', lat: 38.0962, lon: 46.2738, timezone: 'Asia/Tehran' },
  { id: 'karaj', nameFa: 'کرج', nameEn: 'Karaj', lat: 35.8327, lon: 50.9915, timezone: 'Asia/Tehran' },
  { id: 'ahvaz', nameFa: 'اهواز', nameEn: 'Ahvaz', lat: 31.3183, lon: 48.6706, timezone: 'Asia/Tehran' },
  { id: 'qom', nameFa: 'قم', nameEn: 'Qom', lat: 34.6416, lon: 50.8746, timezone: 'Asia/Tehran' },
  { id: 'rasht', nameFa: 'رشت', nameEn: 'Rasht', lat: 37.2808, lon: 49.5832, timezone: 'Asia/Tehran' },
  { id: 'kerman', nameFa: 'کرمان', nameEn: 'Kerman', lat: 30.2839, lon: 57.0834, timezone: 'Asia/Tehran' },
  { id: 'yazd', nameFa: 'یزد', nameEn: 'Yazd', lat: 31.8974, lon: 54.3569, timezone: 'Asia/Tehran' },
  { id: 'urmia', nameFa: 'ارومیه', nameEn: 'Urmia', lat: 37.5527, lon: 45.0761, timezone: 'Asia/Tehran' },
  { id: 'bandar-abbas', nameFa: 'بندرعباس', nameEn: 'Bandar Abbas', lat: 27.1865, lon: 56.2808, timezone: 'Asia/Tehran' },
  { id: 'sari', nameFa: 'ساری', nameEn: 'Sari', lat: 36.5633, lon: 53.0601, timezone: 'Asia/Tehran' },
  { id: 'hamedan', nameFa: 'همدان', nameEn: 'Hamedan', lat: 34.7982, lon: 48.5146, timezone: 'Asia/Tehran' },
  { id: 'kish', nameFa: 'کیش', nameEn: 'Kish Island', lat: 26.5578, lon: 53.9802, timezone: 'Asia/Tehran' },
  { id: 'los-angeles', nameFa: 'لس‌آنجلس', nameEn: 'Los Angeles', lat: 34.0522, lon: -118.2437, timezone: 'America/Los_Angeles' },
  { id: 'new-york', nameFa: 'نیویورک', nameEn: 'New York', lat: 40.7128, lon: -74.006, timezone: 'America/New_York' },
  { id: 'toronto', nameFa: 'تورنتو', nameEn: 'Toronto', lat: 43.6532, lon: -79.3832, timezone: 'America/Toronto' },
  { id: 'vancouver', nameFa: 'ونکوور', nameEn: 'Vancouver', lat: 49.2827, lon: -123.1207, timezone: 'America/Vancouver' },
  { id: 'london', nameFa: 'لندن', nameEn: 'London', lat: 51.5072, lon: -0.1276, timezone: 'Europe/London' },
  { id: 'paris', nameFa: 'پاریس', nameEn: 'Paris', lat: 48.8566, lon: 2.3522, timezone: 'Europe/Paris' },
  { id: 'berlin', nameFa: 'برلین', nameEn: 'Berlin', lat: 52.52, lon: 13.405, timezone: 'Europe/Berlin' },
  { id: 'istanbul', nameFa: 'استانبول', nameEn: 'Istanbul', lat: 41.0082, lon: 28.9784, timezone: 'Europe/Istanbul' },
  { id: 'dubai', nameFa: 'دبی', nameEn: 'Dubai', lat: 25.2048, lon: 55.2708, timezone: 'Asia/Dubai' },
  { id: 'tokyo', nameFa: 'توکیو', nameEn: 'Tokyo', lat: 35.6762, lon: 139.6503, timezone: 'Asia/Tokyo' },
  { id: 'sydney', nameFa: 'سیدنی', nameEn: 'Sydney', lat: -33.8688, lon: 151.2093, timezone: 'Australia/Sydney' },
];

const WEATHER_CACHE_KEY = 'hengam_weather_cache_v1';

function getCityCacheKey(cityId: string): string {
  return `hengam_weather_cache_v2_${cityId}`;
}

function mapWmoCodeToCondition(code: number, isDay: boolean): WeatherCondition {
  if (code === 0) return isDay ? 'clear-day' : 'clear-night';
  if (code === 1 || code === 2) return 'partly-cloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'mist';
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'thunderstorm';
  return 'partly-cloudy';
}

export function getCachedWeather(cityId?: string): WeatherData | null {
  try {
    if (cityId) {
      const perCityRaw = localStorage.getItem(getCityCacheKey(cityId));
      if (perCityRaw) {
        const parsed = JSON.parse(perCityRaw) as WeatherData;
        return { ...parsed, isCached: true };
      }
    }
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherData;
    if (cityId && parsed.cityEn) {
      const preset = CITY_PRESETS.find((c) => c.id === cityId);
      if (preset && preset.nameEn !== parsed.cityEn) {
        return null;
      }
    }
    return { ...parsed, isCached: true };
  } catch {
    return null;
  }
}

export function detectCityFromTimezone(tz: string): CityPreset {
  const match = CITY_PRESETS.find((c) => c.timezone === tz);
  if (match) return match;
  if (tz.startsWith('America/')) return CITY_PRESETS.find((c) => c.id === 'new-york')!;
  if (tz.startsWith('Europe/')) return CITY_PRESETS.find((c) => c.id === 'london')!;
  return CITY_PRESETS[0];
}

export async function fetchWeatherForCity(city: CityPreset): Promise<WeatherData | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m&timezone=auto`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error('Weather fetch failed');
    const json = await res.json();
    const cur = json.current;
    const data: WeatherData = {
      cityFa: city.nameFa,
      cityEn: city.nameEn,
      tempC: Math.round(cur.temperature_2m),
      condition: mapWmoCodeToCondition(Number(cur.weather_code), cur.is_day === 1),
      windKmh: Math.round(cur.wind_speed_10m ?? 0),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      updatedAt: new Date().toISOString(),
      isCached: false,
    };
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
    localStorage.setItem(getCityCacheKey(city.id), JSON.stringify(data));
    return data;
  } catch {
    return getCachedWeather(city.id);
  }
}

export async function searchCityGeocoding(query: string): Promise<CityPreset[]> {
  if (!query.trim()) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=6&language=en&format=json`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.results)) return [];
    return data.results.map((r: { id: number; name: string; country?: string; latitude: number; longitude: number; timezone?: string }) => ({
      id: `custom-${r.id}`,
      nameFa: r.country ? `${r.name} (${r.country})` : r.name,
      nameEn: r.country ? `${r.name}, ${r.country}` : r.name,
      lat: r.latitude,
      lon: r.longitude,
      timezone: r.timezone || 'UTC',
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export function formatTemperature(tempC: number, unit: 'C' | 'F'): number {
  if (unit === 'F') {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}
