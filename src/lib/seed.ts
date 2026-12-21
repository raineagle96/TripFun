import type { ExpenseCategory, PackingCategory, Trip } from '../types';
import { PACKING_TEMPLATE } from './constants';
import { addDays, toISODate, uid } from './utils';

export const emptyBudgets = (): Record<ExpenseCategory, number> => ({
  transport: 0, stay: 0, food: 0, fun: 0, shopping: 0, other: 0,
});

export function templatePacking() {
  return (Object.keys(PACKING_TEMPLATE) as PackingCategory[]).flatMap((category) =>
    PACKING_TEMPLATE[category].map((name) => ({ id: uid(), category, name, qty: 1, packed: false })),
  );
}

export function newTrip(input: { name: string; destination: string; startDate: string; endDate: string; owner: string }): Trip {
  return {
    id: uid(),
    name: input.name,
    destination: input.destination,
    startDate: input.startDate,
    endDate: input.endDate,
    members: [{ id: uid(), name: input.owner || 'Tôi', color: '#4a7a52' }],
    dayTitles: {},
    places: [],
    budgets: emptyBudgets(),
    expenses: [],
    packing: templatePacking(),
    clothes: [],
    outfits: [],
    weather: {},
    travelCache: {},
    createdAt: new Date().toISOString(),
  };
}

/** Chuyến đi mẫu Đà Lạt (dữ liệu minh hoạ, toạ độ gần đúng). */
export function demoTrip(): Trip {
  const start = addDays(toISODate(new Date()), 24);
  const m1 = uid(), m2 = uid(), m3 = uid();
  const t = newTrip({ name: 'Đà Lạt mùa sương', destination: 'Đà Lạt, Lâm Đồng', startDate: start, endDate: addDays(start, 2), owner: 'Tôi' });
  t.members = [
    { id: m1, name: 'Tôi', color: '#4a7a52' },
    { id: m2, name: 'Minh', color: '#c9822b' },
    { id: m3, name: 'Lan', color: '#5b6fa8' },
  ];
  t.destLat = 11.9404;
  t.destLng = 108.4583;
  t.dayTitles = { 0: 'Khám phá Đà Lạt', 1: 'Săn mây & cà phê', 2: 'Chợ phố & về' };
  t.budgets = { transport: 3_600_000, stay: 2_400_000, food: 1_800_000, fun: 900_000, shopping: 600_000, other: 300_000 };
  const P = (o: Partial<Trip['places'][number]> & { name: string; type: 'food' | 'fun' | 'stay' }) =>
    ({ id: uid(), day: null, costPer: 'person' as const, status: 'todo' as const, ...o });
  t.places = [
    P({ name: 'Bánh căn Nhà Chung', type: 'food', day: 0, start: '07:00', end: '08:00', address: '1 Nhà Chung, Phường 3, Đà Lạt', lat: 11.9447, lng: 108.4362, cost: 60000, note: 'Ăn sáng trước khi di chuyển.',
      periods: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ open: { day: d, hour: 6, minute: 0 }, close: { day: d, hour: 11, minute: 0 } })),
      weekdayDescriptions: ['Thứ Hai–Chủ Nhật: 06:00–11:00'] }),
    P({ name: 'Đồi chè Cầu Đất', type: 'fun', day: 0, start: '08:30', end: '10:30', address: 'Xuân Trường, Đà Lạt', lat: 11.8650, lng: 108.5620, cost: 50000, note: 'Chụp ảnh, mang áo khoác.', rating: 4.5, reviewCount: 8200,
      periods: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ open: { day: d, hour: 7, minute: 0 }, close: { day: d, hour: 17, minute: 0 } })),
      weekdayDescriptions: ['Thứ Hai–Chủ Nhật: 07:00–17:00'] }),
    P({ name: 'Ăn trưa', type: 'food', day: 0, start: '11:00', end: '12:00', note: 'Ưu tiên quán gần khu vực tham quan.', cost: 120000 }),
    P({ name: 'Check-in khách sạn', type: 'stay', day: 0, start: '14:00', end: '15:00', address: 'Gần Hồ Xuân Hương, Đà Lạt', lat: 11.9416, lng: 108.4434, cost: 2_400_000, costPer: 'group', note: 'Nhận phòng, gửi hành lý.' }),
    P({ name: 'Chợ đêm Đà Lạt', type: 'food', day: 0, start: '19:00', end: '21:00', address: 'Nguyễn Thị Minh Khai, Phường 1, Đà Lạt', lat: 11.9430, lng: 108.4370, cost: 100000, note: 'Thử bánh tráng nướng, sữa đậu nành.' }),
    P({ name: 'Săn mây đồi Đa Phú', type: 'fun', day: 1, start: '05:00', end: '07:00', address: 'Đa Phú, Phường 7, Đà Lạt', lat: 11.9750, lng: 108.4060, note: 'Đi sớm, mang đèn pin.' }),
    P({ name: 'Cà phê Tùng', type: 'food', day: 1, start: '07:10', end: '08:30', address: '6 Khu Hòa Bình, Phường 1, Đà Lạt', lat: 11.9425, lng: 108.4378, cost: 45000 }),
    P({ name: 'Thung lũng Tình Yêu', type: 'fun', day: 1, start: '09:30', end: '11:30', address: 'Mai Anh Đào, Phường 8, Đà Lạt', lat: 11.9787, lng: 108.4497, cost: 250000 }),
    P({ name: 'Lẩu gà lá é', type: 'food', day: 1, start: '18:30', end: '20:00', address: 'Phường 2, Đà Lạt', lat: 11.9479, lng: 108.4325, cost: 150000 }),
    P({ name: 'Ga Đà Lạt', type: 'fun', day: 2, start: '08:00', end: '09:00', address: '1 Quang Trung, Phường 9, Đà Lạt', lat: 11.9420, lng: 108.4547, cost: 10000 }),
    P({ name: 'Chợ Đà Lạt – mua đặc sản', type: 'fun', day: 2, start: '09:30', end: '11:00', address: 'Nguyễn Thị Minh Khai, Đà Lạt', lat: 11.9432, lng: 108.4374 }),
    P({ name: 'Quảng trường Lâm Viên', type: 'fun', day: null, address: 'Trần Quốc Toản, Phường 10, Đà Lạt', lat: 11.9370, lng: 108.4450, note: 'Để dành nếu còn thời gian.' }),
  ];
  t.expenses = [
    { id: uid(), category: 'transport', title: 'Vé máy bay khứ hồi (3 người)', amount: 3_450_000, date: toISODate(new Date()), paidBy: m1, splitAmong: [m1, m2, m3] },
    { id: uid(), category: 'stay', title: 'Cọc homestay', amount: 1_000_000, date: toISODate(new Date()), paidBy: m2, splitAmong: [m1, m2, m3] },
  ];
  t.packing.forEach((p, i) => { if (i % 3 === 0) p.packed = true; });
  const c = (name: string, kind: Trip['clothes'][number]['kind'], purpose: Trip['clothes'][number]['purpose'], prepared = false) =>
    ({ id: uid(), name, kind, purpose, prepared });
  t.clothes = [
    c('Áo thun trắng', 'top', 'casual', true),
    c('Áo thun be', 'top', 'casual'),
    c('Áo thun đen', 'top', 'casual'),
    c('Hoodie xám', 'outer', 'warm', true),
    c('Sơ mi linen', 'top', 'formal'),
    c('Quần jeans', 'bottom', 'casual', true),
    c('Quần kaki', 'bottom', 'casual'),
    c('Quần short', 'bottom', 'casual'),
    c('Sneaker trắng', 'shoes', 'casual', true),
    c('Giày trekking', 'shoes', 'sport'),
  ];
  const id = (name: string) => t.clothes.find((x) => x.name === name)!.id;
  t.outfits = [
    { day: 0, itemIds: [id('Áo thun trắng'), id('Quần jeans'), id('Sneaker trắng'), id('Hoodie xám')], activity: 'Tham quan' },
    { day: 1, itemIds: [id('Hoodie xám'), id('Quần kaki'), id('Giày trekking')], activity: 'Trekking' },
    { day: 2, itemIds: [id('Sơ mi linen'), id('Quần short'), id('Sneaker trắng')], activity: 'Dạo phố' },
  ];
  return t;
}
