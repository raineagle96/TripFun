import type {
  ClothingKind, ClothingPurpose, ExpenseCategory, PackingCategory, PlaceStatus, PlaceType,
} from '../types';

export const PLACE_TYPES: Record<PlaceType, { label: string; emoji: string; color: string; expense: ExpenseCategory }> = {
  food: { label: 'Ăn uống', emoji: '🍜', color: '#c9822b', expense: 'food' },
  fun: { label: 'Vui chơi', emoji: '🌿', color: '#4a7a52', expense: 'fun' },
  stay: { label: 'Lưu trú', emoji: '🏨', color: '#5b6fa8', expense: 'stay' },
};

export const PLACE_STATUS: Record<PlaceStatus, { label: string; tone: string }> = {
  todo: { label: 'Chưa đi', tone: 'neutral' },
  done: { label: 'Đã đi', tone: 'success' },
  skipped: { label: 'Bỏ qua', tone: 'muted' },
};

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, { label: string; hint: string; emoji: string; color: string }> = {
  transport: { label: 'Di chuyển', hint: 'Xăng, vé máy bay, xe khách', emoji: '✈️', color: '#5b6fa8' },
  stay: { label: 'Lưu trú', hint: 'Khách sạn, homestay', emoji: '🏨', color: '#7a5ba8' },
  food: { label: 'Ăn uống', hint: 'Bữa ăn, cà phê, đồ uống', emoji: '🍜', color: '#c9822b' },
  fun: { label: 'Vui chơi', hint: 'Vé tham quan, trải nghiệm', emoji: '🎡', color: '#4a7a52' },
  shopping: { label: 'Mua sắm', hint: 'Quà, đặc sản', emoji: '🛍️', color: '#c0503f' },
  other: { label: 'Phát sinh', hint: 'Chi phí ngoài dự kiến', emoji: '🧾', color: '#6b756d' },
};

export const PACKING_CATEGORIES: Record<PackingCategory, { label: string; emoji: string }> = {
  clothes: { label: 'Quần áo', emoji: '👕' },
  shoes: { label: 'Giày dép', emoji: '👟' },
  toiletries: { label: 'Đồ vệ sinh cá nhân', emoji: '🧴' },
  electronics: { label: 'Thiết bị điện tử', emoji: '🔌' },
  documents: { label: 'Giấy tờ', emoji: '🪪' },
  medicine: { label: 'Thuốc & vật dụng cá nhân', emoji: '💊' },
  special: { label: 'Đồ dùng đặc biệt', emoji: '🎒' },
};

export const PACKING_TEMPLATE: Record<PackingCategory, string[]> = {
  clothes: ['Đồ ngủ', 'Đồ lót', 'Tất / vớ'],
  shoes: ['Giày đi bộ', 'Dép lê'],
  toiletries: ['Bàn chải, kem đánh răng', 'Sữa rửa mặt', 'Kem chống nắng', 'Khăn mặt'],
  electronics: ['Điện thoại + sạc', 'Pin dự phòng', 'Tai nghe', 'Ổ cắm đa năng'],
  documents: ['CCCD / Hộ chiếu', 'Vé máy bay / vé xe', 'Xác nhận đặt phòng', 'Tiền mặt + thẻ'],
  medicine: ['Thuốc say xe', 'Thuốc đau đầu, hạ sốt', 'Băng cá nhân', 'Khẩu trang'],
  special: ['Ô / áo mưa', 'Bình nước', 'Túi gấp gọn'],
};

export const CLOTHING_KINDS: Record<ClothingKind, { label: string; emoji: string }> = {
  top: { label: 'Áo', emoji: '👕' },
  bottom: { label: 'Quần / váy', emoji: '👖' },
  dress: { label: 'Đầm / set', emoji: '👗' },
  outer: { label: 'Áo khoác', emoji: '🧥' },
  shoes: { label: 'Giày dép', emoji: '👟' },
  accessory: { label: 'Phụ kiện', emoji: '🧢' },
};

export const CLOTHING_PURPOSES: Record<ClothingPurpose, string> = {
  casual: 'Dạo phố',
  warm: 'Giữ ấm',
  formal: 'Lịch sự',
  sport: 'Vận động / trekking',
  beach: 'Đi biển',
  rain: 'Đi mưa',
};

export const ACTIVITIES = ['Dạo phố', 'Tham quan', 'Trekking', 'Đi biển', 'Ăn tối sang', 'Di chuyển', 'Chụp ảnh'];

export const MEMBER_COLORS = ['#4a7a52', '#c9822b', '#5b6fa8', '#c0503f', '#7a5ba8', '#2f8f8a', '#a8775b'];

/** WMO weather code → nhãn tiếng Việt (Open-Meteo). */
export function weatherLabel(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: 'Trời quang', emoji: '☀️' };
  if (code <= 2) return { label: 'Ít mây', emoji: '🌤️' };
  if (code === 3) return { label: 'Nhiều mây', emoji: '☁️' };
  if (code <= 48) return { label: 'Sương mù', emoji: '🌫️' };
  if (code <= 57) return { label: 'Mưa phùn', emoji: '🌦️' };
  if (code <= 67) return { label: 'Mưa', emoji: '🌧️' };
  if (code <= 77) return { label: 'Tuyết', emoji: '❄️' };
  if (code <= 82) return { label: 'Mưa rào', emoji: '🌦️' };
  return { label: 'Dông', emoji: '⛈️' };
}
