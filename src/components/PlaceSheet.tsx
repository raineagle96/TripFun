import { useEffect, useState } from 'react';
import { Camera, Clock, ExternalLink, Navigation, RefreshCw, Star, Trash2, X } from 'lucide-react';
import type { Place, PlaceStatus, PlaceType, Trip } from '../types';
import { useStore } from '../store';
import { PLACE_STATUS, PLACE_TYPES } from '../lib/constants';
import { compressImage, fmtDate, mapsDirectionsUrl, tripDays, uid } from '../lib/utils';
import { getPlaceDetails, type PlaceResult } from '../lib/google';
import { Field, MoneyInput, Sheet, Stars, toast } from './ui';
import { PlaceSearch } from './PlaceSearch';

export const applyResult = (p: Place, r: PlaceResult): Place => ({
  ...p,
  name: p.name && p.googlePlaceId === r.googlePlaceId ? p.name : r.name,
  address: r.address ?? p.address,
  lat: r.lat ?? p.lat,
  lng: r.lng ?? p.lng,
  googlePlaceId: r.googlePlaceId ?? p.googlePlaceId,
  mapsUri: r.mapsUri ?? p.mapsUri,
  rating: r.rating ?? p.rating,
  reviewCount: r.reviewCount ?? p.reviewCount,
  weekdayDescriptions: r.weekdayDescriptions ?? p.weekdayDescriptions,
  periods: r.periods ?? p.periods,
  openNow: r.openNow ?? p.openNow,
  type: guessType(r.types) ?? p.type,
  syncedAt: r.source === 'google' ? new Date().toISOString() : p.syncedAt,
});

function guessType(types?: string[]): PlaceType | undefined {
  if (!types) return undefined;
  if (types.some((t) => /lodging|hotel|hostel|resort|guest_house/.test(t))) return 'stay';
  if (types.some((t) => /restaurant|cafe|food|bakery|bar|meal/.test(t))) return 'food';
  return 'fun';
}

export function blankPlace(day: number | null, type: PlaceType = 'fun'): Place {
  return { id: uid(), name: '', type, day, costPer: 'person', status: 'todo' };
}

export function PlaceSheet({ trip, place, onClose }: { trip: Trip; place: Place | null; onClose: () => void }) {
  const { updateTrip, apiKey } = useStore();
  const [p, setP] = useState<Place | null>(place);
  const [syncing, setSyncing] = useState(false);
  useEffect(() => setP(place), [place]);
  if (!p) return null;
  const isNew = !trip.places.some((x) => x.id === p.id);
  const set = (patch: Partial<Place>) => setP({ ...p, ...patch });
  const setMem = (patch: Partial<NonNullable<Place['memory']>>) => setP({ ...p, memory: { ...p.memory, ...patch } });

  const save = () => {
    if (!p.name.trim()) { toast('Nhập tên địa điểm nhé'); return; }
    updateTrip(trip.id, (t) => {
      const i = t.places.findIndex((x) => x.id === p.id);
      if (i >= 0) t.places[i] = p; else t.places.push(p);
      // xoá cache di chuyển liên quan để tính lại
      Object.keys(t.travelCache).forEach((k) => { if (k.includes(p.id)) delete t.travelCache[k]; });
    });
    toast(isNew ? 'Đã thêm địa điểm' : 'Đã lưu thay đổi');
    onClose();
  };
  const remove = () => {
    if (!confirm(`Xoá “${p.name}”?`)) return;
    updateTrip(trip.id, (t) => { t.places = t.places.filter((x) => x.id !== p.id); });
    onClose();
  };
  const sync = async () => {
    if (!p.googlePlaceId || !apiKey) return;
    setSyncing(true);
    try { setP(applyResult(p, await getPlaceDetails(p.googlePlaceId, apiKey))); toast('Đã đồng bộ từ Google Maps'); }
    catch (e) { toast((e as Error).message); }
    finally { setSyncing(false); }
  };
  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const imgs = await Promise.all(Array.from(files).slice(0, 6).map((f) => compressImage(f)));
    setMem({ photos: [...(p.memory?.photos ?? []), ...imgs].slice(0, 9) });
  };
  const bias = trip.destLat != null ? { lat: trip.destLat, lng: trip.destLng! } : undefined;

  return (
    <Sheet open onClose={onClose} title={isNew ? 'Thêm địa điểm' : p.name}
      footer={
        <div className="row">
          {!isNew && <button className="btn danger" onClick={remove} aria-label="Xoá"><Trash2 size={18} /></button>}
          <button className="btn block grow" onClick={save}>{isNew ? 'Thêm vào chuyến đi' : 'Lưu'}</button>
        </div>
      }>
      <div className="form">
        <div className="card soft" style={{ padding: 14 }}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 10 }}>Tìm & điền tự động từ bản đồ</div>
          <PlaceSearch bias={bias} onPick={(r) => setP(applyResult({ ...p, name: '' }, r))} />
        </div>

        <Field label="Tên địa điểm">
          <input className="input" value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="VD: Bánh căn Nhà Chung" />
        </Field>

        <Field label="Loại địa điểm">
          <div className="chips">
            {(Object.keys(PLACE_TYPES) as PlaceType[]).map((k) => (
              <button key={k} type="button" className={`chip outline ${p.type === k ? 'active' : ''}`} onClick={() => set({ type: k })}>
                {PLACE_TYPES[k].emoji} {PLACE_TYPES[k].label}
              </button>
            ))}
          </div>
        </Field>

        <div className="form-2">
          <Field label="Ngày">
            <select className="select" value={p.day ?? ''} onChange={(e) => set({ day: e.target.value === '' ? null : Number(e.target.value) })}>
              <option value="">Chưa xếp lịch</option>
              {tripDays(trip).map((d) => <option key={d.index} value={d.index}>Ngày {d.index + 1} · {fmtDate(d.iso, true)}</option>)}
            </select>
          </Field>
          <Field label="Trạng thái">
            <select className="select" value={p.status} onChange={(e) => set({ status: e.target.value as PlaceStatus })}>
              {(Object.keys(PLACE_STATUS) as PlaceStatus[]).map((s) => <option key={s} value={s}>{PLACE_STATUS[s].label}</option>)}
            </select>
          </Field>
          <Field label="Thời gian đến">
            <input className="input" type="time" value={p.start ?? ''} onChange={(e) => set({ start: e.target.value || undefined })} />
          </Field>
          <Field label="Thời gian rời đi">
            <input className="input" type="time" value={p.end ?? ''} onChange={(e) => set({ end: e.target.value || undefined })} />
          </Field>
        </div>

        <Field label="Địa chỉ">
          <input className="input" value={p.address ?? ''} onChange={(e) => set({ address: e.target.value })} placeholder="Địa chỉ cụ thể" />
        </Field>

        <div className="form-2">
          <Field label="Chi phí dự kiến">
            <MoneyInput value={p.cost} onChange={(n) => set({ cost: n })} />
          </Field>
          <Field label="Tính theo">
            <select className="select" value={p.costPer} onChange={(e) => set({ costPer: e.target.value as Place['costPer'] })}>
              <option value="person">Mỗi người</option>
              <option value="group">Cả nhóm</option>
            </select>
          </Field>
        </div>

        <Field label="Ghi chú – việc cần làm khi đến">
          <textarea className="textarea" value={p.note ?? ''} onChange={(e) => set({ note: e.target.value })} placeholder="VD: Chụp ảnh, mang áo khoác." />
        </Field>

        {(p.weekdayDescriptions?.length || p.rating != null || p.lat != null) && (
          <div className="card soft" style={{ padding: 14 }}>
            <div className="row between" style={{ marginBottom: 8 }}>
              <div className="small" style={{ fontWeight: 600 }}>Thông tin Google Maps</div>
              {p.googlePlaceId && apiKey && (
                <button type="button" className="link-btn small" onClick={sync} disabled={syncing}>
                  <RefreshCw size={14} className={syncing ? 'spin' : ''} /> Đồng bộ
                </button>
              )}
            </div>
            {p.rating != null && (
              <div className="small row" style={{ gap: 6 }}><Star size={14} fill="#e1a93a" color="#e1a93a" /> {p.rating} · {p.reviewCount?.toLocaleString('vi-VN')} đánh giá</div>
            )}
            {p.weekdayDescriptions?.length ? (
              <div className="small" style={{ marginTop: 8 }}>
                <div className="row" style={{ gap: 6, fontWeight: 600 }}><Clock size={14} /> Giờ hoạt động
                  {p.openNow != null && <span className={`badge ${p.openNow ? '' : 'gray'}`}>{p.openNow ? 'Đang mở' : 'Đang đóng'}</span>}
                </div>
                {p.weekdayDescriptions.map((d) => <div key={d} className="muted xs">{d}</div>)}
              </div>
            ) : null}
            <div className="row wrap" style={{ marginTop: 10 }}>
              <a className="btn soft sm" href={mapsDirectionsUrl(p)} target="_blank" rel="noreferrer"><Navigation size={15} />Chỉ đường</a>
              {p.mapsUri && <a className="btn secondary sm" href={p.mapsUri} target="_blank" rel="noreferrer"><ExternalLink size={15} />Mở Google Maps</a>}
            </div>
            {p.syncedAt && <div className="xs muted" style={{ marginTop: 8 }}>Đồng bộ lần cuối: {new Date(p.syncedAt).toLocaleString('vi-VN')}</div>}
          </div>
        )}

        <div className="card soft" style={{ padding: 14 }}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>Trải nghiệm tại đây</div>
          <Stars value={p.memory?.stars} onChange={(v) => setMem({ stars: v })} />
          <textarea className="textarea" style={{ marginTop: 8 }} value={p.memory?.text ?? ''} onChange={(e) => setMem({ text: e.target.value })}
            placeholder="Món ngon? View đẹp? Lần sau có quay lại không…" />
          <div className="photo-row" style={{ marginTop: 10 }}>
            {p.memory?.photos?.map((src, i) => (
              <div key={i} style={{ position: 'relative' }}>
                <img src={src} alt="" />
                <button type="button" className="icon-btn sm" style={{ position: 'absolute', top: -8, right: -8, width: 24, height: 24 }}
                  onClick={() => setMem({ photos: p.memory!.photos!.filter((_, j) => j !== i) })} aria-label="Xoá ảnh"><X size={12} /></button>
              </div>
            ))}
            <label className="btn secondary sm" style={{ height: 78, width: 78, borderRadius: 14, flexDirection: 'column', gap: 2 }}>
              <Camera size={18} /><span className="xs">Thêm ảnh</span>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => addPhotos(e.target.files)} />
            </label>
          </div>
        </div>
      </div>
    </Sheet>
  );
}
