// ===== Domain model của TripFun =====

export type PlaceType = 'food' | 'fun' | 'stay';
export type PlaceStatus = 'todo' | 'done' | 'skipped';

/** Theo định dạng Google Places API (New) – regularOpeningHours.periods (day: 0 = Chủ nhật). */
export interface OpeningPoint { day: number; hour: number; minute: number }
export interface OpeningPeriod { open: OpeningPoint; close?: OpeningPoint }

export interface PlaceMemory {
  stars?: number;
  text?: string;
  photos?: string[]; // dataURL đã nén
  visitedAt?: string;
}

export interface Place {
  id: string;
  name: string;
  type: PlaceType;
  /** Chỉ số ngày trong chuyến (0-based). null = chỉ lưu vào danh sách, chưa xếp lịch. */
  day: number | null;
  start?: string; // "HH:MM" – thời gian đến
  end?: string; // "HH:MM" – thời gian rời đi
  address?: string;
  lat?: number;
  lng?: number;
  googlePlaceId?: string;
  mapsUri?: string;
  weekdayDescriptions?: string[];
  periods?: OpeningPeriod[];
  openNow?: boolean;
  rating?: number;
  reviewCount?: number;
  cost?: number;
  costPer: 'person' | 'group';
  note?: string;
  status: PlaceStatus;
  memory?: PlaceMemory;
  syncedAt?: string;
}

export interface Member { id: string; name: string; color: string }

export type ExpenseCategory = 'transport' | 'stay' | 'food' | 'fun' | 'shopping' | 'other';

export interface Expense {
  id: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string; // yyyy-mm-dd
  paidBy: string; // member id
  splitAmong: string[]; // member ids
  note?: string;
}

export type PackingCategory =
  | 'clothes' | 'shoes' | 'toiletries' | 'electronics' | 'documents' | 'medicine' | 'special';

export interface PackingItem {
  id: string;
  category: PackingCategory;
  name: string;
  qty: number;
  packed: boolean;
}

export type ClothingKind = 'top' | 'bottom' | 'dress' | 'outer' | 'shoes' | 'accessory';
export type ClothingPurpose = 'casual' | 'warm' | 'formal' | 'sport' | 'beach' | 'rain';

export interface ClothingItem {
  id: string;
  name: string;
  kind: ClothingKind;
  purpose: ClothingPurpose;
  photo?: string;
  prepared: boolean;
}

export interface DayWeather {
  tMax: number;
  tMin: number;
  code: number;
  rain?: number; // xác suất mưa %
  source: 'forecast' | 'last-year';
}

export interface DayOutfit {
  day: number;
  itemIds: string[];
  activity: string;
  note?: string;
}

export interface TravelInfo { minutes: number; meters: number; source: 'google' | 'estimate' }

export interface Trip {
  id: string;
  name: string;
  destination: string;
  destLat?: number;
  destLng?: number;
  startDate: string; // yyyy-mm-dd
  endDate: string;
  cover?: string;
  members: Member[];
  dayTitles: Record<number, string>;
  places: Place[];
  budgets: Record<ExpenseCategory, number>;
  expenses: Expense[];
  packing: PackingItem[];
  clothes: ClothingItem[];
  outfits: DayOutfit[];
  weather: Record<number, DayWeather>;
  travelCache: Record<string, TravelInfo>;
  createdAt: string;
}

export interface Settings {
  googleApiKey: string;
  travelMode: 'DRIVE' | 'TWO_WHEELER' | 'WALK';
}

export interface AppState {
  trips: Trip[];
  settings: Settings;
}
