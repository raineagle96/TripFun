/** Thời tiết từ Open-Meteo (miễn phí, không cần key). */
import type { DayWeather, Trip } from '../types';
import { addDays, diffDays, toISODate } from './utils';

export async function geocode(name: string): Promise<{ lat: number; lng: number } | null> {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=vi`,
  );
  if (!res.ok) return null;
  const j = await res.json();
  const r = j?.results?.[0];
  return r ? { lat: r.latitude, lng: r.longitude } : null;
}

/**
 * Trong vòng 16 ngày tới → dự báo thật.
 * Xa hơn → dùng số liệu cùng kỳ năm ngoái để tham khảo khi chọn outfit.
 */
export async function fetchTripWeather(trip: Trip, lat: number, lng: number): Promise<Record<number, DayWeather>> {
  const today = toISODate(new Date());
  const ahead = diffDays(today, trip.endDate);
  const useForecast = ahead <= 15 && diffDays(today, trip.startDate) >= -1;
  const shift = useForecast ? 0 : -364; // giữ nguyên thứ trong tuần
  const start = addDays(trip.startDate, shift);
  const end = addDays(trip.endDate, shift);
  const base = useForecast
    ? 'https://api.open-meteo.com/v1/forecast'
    : 'https://archive-api.open-meteo.com/v1/archive';
  const daily = useForecast
    ? 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max'
    : 'temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum';
  const res = await fetch(
    `${base}?latitude=${lat}&longitude=${lng}&daily=${daily}&timezone=auto&start_date=${start}&end_date=${end}`,
  );
  if (!res.ok) throw new Error('Không lấy được thời tiết');
  const j = await res.json();
  const out: Record<number, DayWeather> = {};
  (j.daily?.time as string[] | undefined)?.forEach((_, i) => {
    out[i] = {
      tMax: Math.round(j.daily.temperature_2m_max[i]),
      tMin: Math.round(j.daily.temperature_2m_min[i]),
      code: j.daily.weather_code[i],
      rain: useForecast
        ? j.daily.precipitation_probability_max?.[i]
        : j.daily.precipitation_sum?.[i] > 1 ? 70 : 10,
      source: useForecast ? 'forecast' : 'last-year',
    };
  });
  return out;
}
