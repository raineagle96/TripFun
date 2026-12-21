import type { ExpenseCategory, OpeningPeriod, Place, Trip, TravelInfo } from '../types';
import { PLACE_TYPES } from './constants';

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

const money = new Intl.NumberFormat('vi-VN');
export const fmtMoney = (n: number) => `${money.format(Math.round(n || 0))}đ`;
export const fmtShortMoney = (n: number) => {
  const v = Math.abs(n);
  if (v >= 1_000_000) return `${(n / 1_000_000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}tr`;
  if (v >= 1_000) return `${Math.round(n / 1_000)}k`;
  return `${Math.round(n)}đ`;
};

// ---------- Ngày giờ ----------
export const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
export const parseDate = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};
export const addDays = (s: string, n: number) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};
export const diffDays = (a: string, b: string) =>
  Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);

export function tripDays(trip: Pick<Trip, 'startDate' | 'endDate'>) {
  const n = Math.max(1, diffDays(trip.startDate, trip.endDate) + 1);
  return Array.from({ length: Math.min(n, 60) }, (_, i) => {
    const iso = addDays(trip.startDate, i);
    return { index: i, iso, date: parseDate(iso) };
  });
}

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const fmtDate = (s: string, withWeekday = false) => {
  const d = parseDate(s);
  const base = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  return withWeekday ? `${WEEKDAYS[d.getDay()]}, ${base}` : base;
};
export const fmtRange = (a: string, b: string) => `${fmtDate(a)} – ${fmtDate(b)}/${parseDate(b).getFullYear()}`;

export function tripPhase(trip: Trip, today = toISODate(new Date())) {
  const until = diffDays(today, trip.startDate);
  if (until > 0) return { phase: 'upcoming' as const, until, dayIndex: -1 };
  const after = diffDays(trip.endDate, today);
  if (after > 0) return { phase: 'ended' as const, until, dayIndex: -1 };
  return { phase: 'ongoing' as const, until: 0, dayIndex: diffDays(trip.startDate, today) };
}

export const timeToMin = (t?: string) => {
  if (!t || !/^\d{1,2}:\d{2}$/.test(t)) return null;
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const minToTime = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fmtDuration = (min: number) =>
  min < 60 ? `${min} phút` : `${Math.floor(min / 60)}g${min % 60 ? ` ${min % 60}p` : ''}`;

// ---------- Địa điểm & lịch trình ----------
export const sortByTime = (a: Place, b: Place) =>
  (timeToMin(a.start) ?? 9999) - (timeToMin(b.start) ?? 9999);

export const placesOfDay = (trip: Trip, day: number) =>
  trip.places.filter((p) => p.day === day).sort(sortByTime);

export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6_371_000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Ước lượng khi chưa có dữ liệu Routes API: đường thực tế ~1.35× đường chim bay, ~28 km/h + 5 phút gửi xe. */
export function estimateTravel(a: Place, b: Place): TravelInfo | null {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const meters = haversine({ lat: a.lat, lng: a.lng }, { lat: b.lat, lng: b.lng }) * 1.35;
  const minutes = Math.round((meters / 1000 / 28) * 60 + 5);
  return { meters: Math.round(meters), minutes, source: 'estimate' };
}

export const travelKey = (a: Place, b: Place) => `${a.id}>${b.id}`;
export const getTravel = (trip: Trip, a: Place, b: Place): TravelInfo | null =>
  trip.travelCache[travelKey(a, b)] ?? estimateTravel(a, b);

/** Địa điểm có mở cửa tại thời điểm (thứ trong tuần, phút trong ngày) không. undefined = không rõ. */
export function isOpenAt(periods: OpeningPeriod[] | undefined, weekday: number, minute: number): boolean | undefined {
  if (!periods || periods.length === 0) return undefined;
  if (periods.length === 1 && !periods[0].close) return true; // mở 24/7
  const t = weekday * 1440 + minute;
  const WEEK = 7 * 1440;
  return periods.some((p) => {
    if (!p.close) return false;
    let o = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    let c = p.close.day * 1440 + p.close.hour * 60 + p.close.minute;
    if (c <= o) c += WEEK;
    return (t >= o && t < c) || (t + WEEK >= o && t + WEEK < c);
  });
}

export type WarningKind = 'invalid' | 'overlap' | 'travel' | 'closed';
export interface ScheduleWarning { placeId: string; kind: WarningKind; message: string }

export function checkDay(trip: Trip, day: number): ScheduleWarning[] {
  const list = placesOfDay(trip, day).filter((p) => p.status !== 'skipped');
  const out: ScheduleWarning[] = [];
  const weekday = parseDate(addDays(trip.startDate, day)).getDay();
  list.forEach((p, i) => {
    const s = timeToMin(p.start);
    const e = timeToMin(p.end);
    if (s != null && e != null && e <= s) {
      out.push({ placeId: p.id, kind: 'invalid', message: 'Giờ rời đi phải sau giờ đến.' });
    }
    if (s != null && p.periods?.length) {
      const open = isOpenAt(p.periods, weekday, s);
      if (open === false) out.push({ placeId: p.id, kind: 'closed', message: `Có thể đóng cửa lúc ${p.start}.` });
    }
    const next = list[i + 1];
    if (!next) return;
    const ns = timeToMin(next.start);
    const pe = e ?? s;
    if (pe == null || ns == null) return;
    if (ns < pe) {
      out.push({ placeId: next.id, kind: 'overlap', message: `Trùng giờ với “${p.name}” (${p.start}–${p.end ?? '?'}).` });
      return;
    }
    const tr = getTravel(trip, p, next);
    if (tr && ns - pe < tr.minutes) {
      out.push({
        placeId: next.id,
        kind: 'travel',
        message: `Chỉ có ${ns - pe} phút để di chuyển từ “${p.name}”, cần khoảng ${fmtDuration(tr.minutes)}.`,
      });
    }
  });
  return out;
}

export function checkTrip(trip: Trip) {
  return tripDays(trip).flatMap((d) => checkDay(trip, d.index));
}

export const placeCost = (p: Place, people: number) =>
  (p.cost || 0) * (p.costPer === 'person' ? Math.max(1, people) : 1);

// ---------- Chi phí ----------
export function totals(trip: Trip) {
  const people = Math.max(1, trip.members.length);
  const budget = Object.values(trip.budgets).reduce((s, n) => s + (n || 0), 0);
  const actual = trip.expenses.reduce((s, e) => s + e.amount, 0);
  const byCat = {} as Record<ExpenseCategory, { budget: number; actual: number; planned: number }>;
  (Object.keys(trip.budgets) as ExpenseCategory[]).forEach((c) => {
    byCat[c] = { budget: trip.budgets[c] || 0, actual: 0, planned: 0 };
  });
  trip.expenses.forEach((e) => { byCat[e.category].actual += e.amount; });
  trip.places.forEach((p) => {
    if (p.day == null || p.status === 'skipped') return;
    byCat[PLACE_TYPES[p.type].expense].planned += placeCost(p, people);
  });
  const planned = Object.values(byCat).reduce((s, c) => s + c.planned, 0);
  return { budget, actual, planned, byCat };
}

/** Số dư từng thành viên (dương = được nhận lại) và danh sách chuyển khoản tối thiểu. */
export function settle(trip: Trip) {
  const bal: Record<string, number> = {};
  trip.members.forEach((m) => { bal[m.id] = 0; });
  trip.expenses.forEach((e) => {
    const among = e.splitAmong.filter((id) => id in bal);
    if (!among.length || !(e.paidBy in bal)) return;
    bal[e.paidBy] += e.amount;
    const share = e.amount / among.length;
    among.forEach((id) => { bal[id] -= share; });
  });
  const debtors = Object.entries(bal).filter(([, v]) => v < -0.5).map(([id, v]) => ({ id, v: -v })).sort((a, b) => b.v - a.v);
  const creditors = Object.entries(bal).filter(([, v]) => v > 0.5).map(([id, v]) => ({ id, v })).sort((a, b) => b.v - a.v);
  const transfers: { from: string; to: string; amount: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amt = Math.min(debtors[i].v, creditors[j].v);
    transfers.push({ from: debtors[i].id, to: creditors[j].id, amount: Math.round(amt) });
    debtors[i].v -= amt;
    creditors[j].v -= amt;
    if (debtors[i].v < 0.5) i++;
    if (creditors[j].v < 0.5) j++;
  }
  return { balances: bal, transfers };
}

// ---------- Ảnh ----------
export function compressImage(file: File, max = 720, quality = 0.75): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Không đọc được ảnh'));
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const mapsDirectionsUrl = (p: Place) => {
  const dest = p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : encodeURIComponent(`${p.name} ${p.address ?? ''}`);
  const pid = p.googlePlaceId ? `&destination_place_id=${p.googlePlaceId}` : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${pid}`;
};

export const mapsDayRouteUrl = (places: Place[]) => {
  const pts = places.filter((p) => p.lat != null && p.lng != null);
  if (pts.length < 2) return pts[0] ? mapsDirectionsUrl(pts[0]) : null;
  const ll = (p: Place) => `${p.lat},${p.lng}`;
  const origin = ll(pts[0]);
  const dest = ll(pts[pts.length - 1]);
  const way = pts.slice(1, -1).map(ll).join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}${way ? `&waypoints=${encodeURIComponent(way)}` : ''}`;
};
