import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, CalendarDays, ChevronRight, ImagePlus, Luggage, MapPin, Pencil, Shirt, Trash2, Wallet,
} from 'lucide-react';
import { useStore } from '../store';
import { TopBar, useTrip } from '../components/Layout';
import { Avatar, Field, Progress, Ring, Sheet, toast } from '../components/ui';
import { PLACE_TYPES, weatherLabel } from '../lib/constants';
import {
  checkTrip, compressImage, fmtDate, fmtMoney, fmtRange, placesOfDay, tripDays, tripPhase, totals,
} from '../lib/utils';
import { fetchTripWeather, geocode } from '../lib/weather';
import { coverStyle } from './Home';
import type { Trip } from '../types';

export function useTripWeather(trip?: Trip) {
  const { updateTrip } = useStore();
  const [loading, setLoading] = useState(false);
  const has = trip && Object.keys(trip.weather ?? {}).length > 0;
  const key = trip ? `${trip.id}|${trip.startDate}|${trip.endDate}` : '';
  useEffect(() => {
    if (!trip || has) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        let lat = trip.destLat, lng = trip.destLng;
        if (lat == null || lng == null) {
          const g = await geocode(trip.destination.split(',')[0]);
          if (!g) return;
          lat = g.lat; lng = g.lng;
          updateTrip(trip.id, (t) => { t.destLat = g.lat; t.destLng = g.lng; });
        }
        const w = await fetchTripWeather(trip, lat, lng);
        if (alive) updateTrip(trip.id, (t) => { t.weather = w; });
      } catch { /* offline – bỏ qua */ } finally { if (alive) setLoading(false); }
    })();
    return () => { alive = false; };
  }, [key, has]); // eslint-disable-line react-hooks/exhaustive-deps
  return loading;
}

export default function Dashboard() {
  const trip = useTrip();
  const [editing, setEditing] = useState(false);
  const weatherLoading = useTripWeather(trip);
  if (!trip) return <NotFound />;

  const tt = totals(trip);
  const ph = tripPhase(trip);
  const days = tripDays(trip);
  const scheduled = trip.places.filter((p) => p.day != null);
  const visited = scheduled.filter((p) => p.status === 'done').length;
  const packed = trip.packing.filter((p) => p.packed).length;
  const packPct = trip.packing.length ? (packed / trip.packing.length) * 100 : 0;
  const outfitPrepared = trip.clothes.filter((c) => c.prepared).length;
  const warnings = checkTrip(trip);
  const focusDay = ph.phase === 'ongoing' ? ph.dayIndex : 0;
  const focusStops = placesOfDay(trip, focusDay);
  const w = trip.weather?.[focusDay];
  const spentPct = tt.budget ? (tt.actual / tt.budget) * 100 : 0;

  return (
    <div className="page">
      <TopBar title={trip.name} sub={`${fmtRange(trip.startDate, trip.endDate)} · ${days.length} ngày`} back="/"
        actions={<button className="icon-btn" onClick={() => setEditing(true)} aria-label="Sửa chuyến đi"><Pencil size={18} /></button>} />

      <div className="grid grid-desk-main">
        <div className="col" style={{ gap: 14 }}>
          <section className="dash-hero">
            <div className="bg" style={{ ...coverStyle(trip), opacity: trip.cover ? .6 : 1 }} />
            <div className="row between">
              <span className="badge" style={{ background: 'rgba(255,255,255,.92)' }}><MapPin size={12} />{trip.destination}</span>
              <div className="avatars">{trip.members.slice(0, 4).map((m) => <Avatar key={m.id} m={m} size={30} />)}</div>
            </div>
            <div>
              <h2>{trip.name}</h2>
              <div className="small" style={{ opacity: .9, marginTop: 4 }}>
                {fmtDate(trip.startDate, true)} → {fmtDate(trip.endDate, true)}
              </div>
              <div className="countdown" style={{ marginTop: 14 }}>
                {ph.phase === 'upcoming' && <><b>{ph.until}</b><span>ngày nữa là lên đường</span></>}
                {ph.phase === 'ongoing' && <><b>N{ph.dayIndex + 1}</b><span>đang trong chuyến đi 🎒</span></>}
                {ph.phase === 'ended' && <span style={{ fontSize: 18 }}>Chuyến đi đã kết thúc – xem lại kỷ niệm nhé ✨</span>}
              </div>
            </div>
          </section>

          <div className="grid-2 grid-desk-4" style={{ display: 'grid' }}>
            <Link to={`/trip/${trip.id}/expenses`} className="card stat">
              <span className="label"><Wallet size={14} />Ngân sách dự kiến</span>
              <span className="value">{fmtMoney(tt.budget)}</span>
              <span className="xs muted">Lịch trình ước tính {fmtMoney(tt.planned)}</span>
            </Link>
            <Link to={`/trip/${trip.id}/expenses`} className="card stat">
              <span className="label"><Wallet size={14} />Chi phí thực tế</span>
              <span className="value" style={{ color: spentPct > 100 ? 'var(--red)' : undefined }}>{fmtMoney(tt.actual)}</span>
              <Progress value={spentPct} over={spentPct > 100} />
            </Link>
            <Link to={`/trip/${trip.id}/itinerary`} className="card stat">
              <span className="label"><CalendarDays size={14} />Địa điểm đã lên kế hoạch</span>
              <span className="value serif">{scheduled.length}</span>
              <span className="xs muted">{visited} đã đi · {trip.places.length - scheduled.length} đang lưu</span>
            </Link>
            <Link to={`/trip/${trip.id}/packing`} className="card stat">
              <span className="label"><Luggage size={14} />Chuẩn bị hành lý</span>
              <span className="value">{Math.round(packPct)}%</span>
              <Progress value={packPct} />
              <span className="xs muted">{packed}/{trip.packing.length} món đã xếp</span>
            </Link>
          </div>

          {warnings.length > 0 && (
            <Link to={`/trip/${trip.id}/itinerary`} className="alert warn">
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <div className="grow"><b>{warnings.length} cảnh báo lịch trình</b> – trùng giờ, thiếu thời gian di chuyển hoặc địa điểm đóng cửa.</div>
              <ChevronRight size={18} />
            </Link>
          )}
        </div>

        <div className="col" style={{ gap: 14 }}>
          <div className="grid-2" style={{ display: 'grid' }}>
            <div className="card">
              <div className="small muted">Thời tiết {ph.phase === 'ongoing' ? 'hôm nay' : 'ngày 1'}</div>
              {w ? (
                <>
                  <div className="row between" style={{ marginTop: 6 }}>
                    <span className="serif" style={{ fontSize: 34, fontWeight: 500 }}>{w.tMax}°</span>
                    <span style={{ fontSize: 34 }}>{weatherLabel(w.code).emoji}</span>
                  </div>
                  <div className="small">{weatherLabel(w.code).label}</div>
                  <div className="xs muted">C: {w.tMax}° · T: {w.tMin}°{w.source === 'last-year' ? ' · cùng kỳ năm ngoái' : ''}</div>
                </>
              ) : <div className="small muted" style={{ marginTop: 8 }}>{weatherLoading ? 'Đang lấy dữ liệu…' : 'Chưa có dữ liệu thời tiết (cần kết nối mạng).'}</div>}
            </div>
            <Link to={`/trip/${trip.id}/packing`} className="card">
              <div className="small muted">Tiến độ chuẩn bị</div>
              <div className="row" style={{ marginTop: 8 }}>
                <Ring value={packPct} size={66} />
              </div>
              <div className="xs muted" style={{ marginTop: 6 }}><Shirt size={12} /> {outfitPrepared}/{trip.clothes.length} món đồ outfit</div>
            </Link>
          </div>

          <div className="card">
            <div className="row between" style={{ marginBottom: 10 }}>
              <div className="card-title">{ph.phase === 'ongoing' ? 'Hôm nay' : 'Ngày 1'} · {trip.dayTitles[focusDay] ?? fmtDate(days[focusDay]?.iso ?? trip.startDate, true)}</div>
              <Link to={`/trip/${trip.id}/itinerary`} className="link-btn small">Xem hết<ChevronRight size={15} /></Link>
            </div>
            {focusStops.length === 0 && <div className="small muted">Chưa có hoạt động nào.</div>}
            {focusStops.slice(0, 5).map((p) => (
              <div key={p.id} className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
                <span className="xs muted" style={{ width: 42 }}>{p.start ?? '--:--'}</span>
                <span>{PLACE_TYPES[p.type].emoji}</span>
                <span className="grow ellipsis small" style={{ fontWeight: 500, textDecoration: p.status === 'skipped' ? 'line-through' : undefined }}>{p.name}</span>
                {p.status === 'done' && <span className="badge">Đã đi</span>}
              </div>
            ))}
          </div>

          <Link to={`/trip/${trip.id}/outfits`} className="card row">
            <span className="cat-ic" style={{ background: 'var(--green-100)' }}><Shirt size={18} className="green" /></span>
            <div className="grow"><div className="card-title">Outfit theo ngày</div><div className="xs muted">{trip.outfits.filter((o) => o.itemIds.length).length}/{days.length} ngày đã lên đồ</div></div>
            <ChevronRight size={18} className="muted" />
          </Link>
        </div>
      </div>

      <EditTripSheet trip={trip} open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}

function EditTripSheet({ trip, open, onClose }: { trip: Trip; open: boolean; onClose: () => void }) {
  const { updateTrip, removeTrip } = useStore();
  const nav = useNavigate();
  const [f, setF] = useState({ name: trip.name, destination: trip.destination, startDate: trip.startDate, endDate: trip.endDate });
  useEffect(() => { if (open) setF({ name: trip.name, destination: trip.destination, startDate: trip.startDate, endDate: trip.endDate }); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    if (f.endDate < f.startDate) { toast('Ngày kết thúc phải sau ngày bắt đầu'); return; }
    const datesChanged = f.startDate !== trip.startDate || f.endDate !== trip.endDate;
    const destChanged = f.destination !== trip.destination;
    updateTrip(trip.id, (t) => {
      Object.assign(t, f);
      if (datesChanged || destChanged) t.weather = {};
      if (destChanged) { t.destLat = undefined; t.destLng = undefined; }
    });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Thông tin chuyến đi"
      footer={<div className="row">
        <button className="btn danger" aria-label="Xoá chuyến đi" onClick={() => {
          if (confirm(`Xoá chuyến “${trip.name}”? Không thể hoàn tác.`)) { removeTrip(trip.id); nav('/'); }
        }}><Trash2 size={18} /></button>
        <button className="btn block grow" onClick={save}>Lưu</button>
      </div>}>
      <div className="form">
        <Field label="Tên chuyến đi"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Điểm đến"><input className="input" value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} /></Field>
        <div className="form-2">
          <Field label="Bắt đầu"><input className="input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
          <Field label="Kết thúc"><input className="input" type="date" value={f.endDate} min={f.startDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
        </div>
        <Field label="Ảnh bìa">
          <label className="btn secondary"><ImagePlus size={18} />{trip.cover ? 'Đổi ảnh bìa' : 'Tải ảnh bìa'}
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const src = await compressImage(file, 1200, 0.8);
              updateTrip(trip.id, (t) => { t.cover = src; });
              toast('Đã cập nhật ảnh bìa');
            }} />
          </label>
        </Field>
      </div>
    </Sheet>
  );
}

export function NotFound() {
  return (
    <div className="page">
      <TopBar title="Không tìm thấy chuyến đi" back="/" />
      <div className="card"><div className="empty"><div className="emoji">🗺️</div>Chuyến đi này không tồn tại hoặc đã bị xoá.</div></div>
    </div>
  );
}
