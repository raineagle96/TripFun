/**
 * Tích hợp Google Maps Platform:
 *  - Places API (New): Text Search + Place Details  → địa chỉ, toạ độ, giờ mở cửa, đánh giá
 *  - Routes API: computeRoutes                      → khoảng cách & thời gian di chuyển
 *  - Maps JavaScript API                            → bản đồ hiển thị tất cả địa điểm
 * Khi chưa có API key, app tự dùng OpenStreetMap (Nominatim + Leaflet) làm phương án dự phòng.
 */
import type { OpeningPeriod, Place, TravelInfo } from '../types';

const PLACE_FIELDS = [
  'id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount',
  'regularOpeningHours', 'currentOpeningHours', 'googleMapsUri', 'types',
];

export interface PlaceResult {
  googlePlaceId?: string;
  name: string;
  address?: string;
  lat?: number;
  lng?: number;
  rating?: number;
  reviewCount?: number;
  weekdayDescriptions?: string[];
  periods?: OpeningPeriod[];
  openNow?: boolean;
  mapsUri?: string;
  types?: string[];
  source: 'google' | 'osm';
}

export const envApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';

interface GPlace {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  location?: { latitude: number; longitude: number };
  rating?: number;
  userRatingCount?: number;
  regularOpeningHours?: { periods?: OpeningPeriod[]; weekdayDescriptions?: string[]; openNow?: boolean };
  currentOpeningHours?: { periods?: OpeningPeriod[]; weekdayDescriptions?: string[]; openNow?: boolean };
  googleMapsUri?: string;
  types?: string[];
}

function mapGPlace(p: GPlace): PlaceResult {
  const hours = p.regularOpeningHours ?? p.currentOpeningHours;
  return {
    googlePlaceId: p.id,
    name: p.displayName?.text ?? 'Không tên',
    address: p.formattedAddress,
    lat: p.location?.latitude,
    lng: p.location?.longitude,
    rating: p.rating,
    reviewCount: p.userRatingCount,
    // currentOpeningHours ưu tiên cho mô tả vì có thể chứa lịch đặc biệt (lễ, Tết)
    weekdayDescriptions: p.currentOpeningHours?.weekdayDescriptions ?? hours?.weekdayDescriptions,
    periods: hours?.periods,
    openNow: p.currentOpeningHours?.openNow ?? hours?.openNow,
    mapsUri: p.googleMapsUri,
    types: p.types,
    source: 'google',
  };
}

async function gFetch<T>(url: string, key: string, fieldMask: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': fieldMask,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message ?? `Google API lỗi ${res.status}`);
  return json as T;
}

export async function searchPlaces(
  query: string,
  key: string,
  bias?: { lat: number; lng: number },
): Promise<PlaceResult[]> {
  if (!query.trim()) return [];
  if (!key) return searchOSM(query, bias);
  const json = await gFetch<{ places?: GPlace[] }>(
    'https://places.googleapis.com/v1/places:searchText',
    key,
    PLACE_FIELDS.map((f) => `places.${f}`).join(','),
    {
      textQuery: query,
      languageCode: 'vi',
      regionCode: 'VN',
      pageSize: 8,
      ...(bias ? { locationBias: { circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 30000 } } } : {}),
    },
  );
  return (json.places ?? []).map(mapGPlace);
}

/** Place Details – dùng khi bấm "Đồng bộ" để cập nhật giờ mở cửa, đánh giá mới nhất. */
export async function getPlaceDetails(placeId: string, key: string): Promise<PlaceResult> {
  const json = await gFetch<GPlace>(
    `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=vi`,
    key,
    PLACE_FIELDS.join(','),
  );
  return mapGPlace(json);
}

export async function computeRoute(
  a: Place,
  b: Place,
  key: string,
  mode: 'DRIVE' | 'TWO_WHEELER' | 'WALK' = 'TWO_WHEELER',
): Promise<TravelInfo> {
  const wp = (p: Place) =>
    p.googlePlaceId
      ? { placeId: p.googlePlaceId }
      : { location: { latLng: { latitude: p.lat, longitude: p.lng } } };
  const json = await gFetch<{ routes?: { duration?: string; distanceMeters?: number }[] }>(
    'https://routes.googleapis.com/directions/v2:computeRoutes',
    key,
    'routes.duration,routes.distanceMeters',
    { origin: wp(a), destination: wp(b), travelMode: mode, languageCode: 'vi' },
  );
  const r = json.routes?.[0];
  if (!r) throw new Error('Không tìm được tuyến đường');
  const seconds = parseInt(r.duration ?? '0', 10);
  return { minutes: Math.max(1, Math.round(seconds / 60)), meters: r.distanceMeters ?? 0, source: 'google' };
}

// ---------- Fallback OpenStreetMap ----------
async function searchOSM(query: string, bias?: { lat: number; lng: number }): Promise<PlaceResult[]> {
  const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '8', 'accept-language': 'vi', countrycodes: 'vn' });
  if (bias) {
    const d = 0.4;
    params.set('viewbox', `${bias.lng - d},${bias.lat + d},${bias.lng + d},${bias.lat - d}`);
  }
  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
  if (!res.ok) throw new Error('Không tìm được địa điểm');
  const json = (await res.json()) as { display_name: string; name?: string; lat: string; lon: string }[];
  return json.map((r) => ({
    name: r.name || r.display_name.split(',')[0],
    address: r.display_name,
    lat: parseFloat(r.lat),
    lng: parseFloat(r.lon),
    source: 'osm' as const,
  }));
}

// ---------- Maps JavaScript API loader ----------
let mapsPromise: Promise<unknown> | null = null;
export function loadGoogleMaps(key: string): Promise<unknown> {
  const w = window as unknown as { google?: { maps?: unknown }; __tripfunMapsReady?: () => void };
  if (w.google?.maps) return Promise.resolve(w.google);
  if (mapsPromise) return mapsPromise;
  mapsPromise = new Promise((resolve, reject) => {
    w.__tripfunMapsReady = () => resolve(w.google);
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&language=vi&callback=__tripfunMapsReady`;
    s.async = true;
    s.onerror = () => { mapsPromise = null; reject(new Error('Không tải được Google Maps')); };
    document.head.appendChild(s);
  });
  return mapsPromise;
}
