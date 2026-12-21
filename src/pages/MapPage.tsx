import { useCallback, useMemo, useState } from 'react';
import { Navigation, Plus, Search } from 'lucide-react';
import { useStore } from '../store';
import { TopBar, useTrip } from '../components/Layout';
import { NotFound } from './Dashboard';
import { MapView, type MapPoint } from '../components/MapView';
import { PlaceSheet, applyResult, blankPlace } from '../components/PlaceSheet';
import { PlaceSearch } from '../components/PlaceSearch';
import { Sheet, toast } from '../components/ui';
import { MEMBER_COLORS, PLACE_TYPES } from '../lib/constants';
import { fmtDuration, getTravel, mapsDayRouteUrl, placesOfDay, tripDays } from '../lib/utils';
import type { Place } from '../types';

const DAY_COLORS = ['#4a7a52', '#c9822b', '#5b6fa8', '#c0503f', '#7a5ba8', '#2f8f8a', ...MEMBER_COLORS];

export default function MapPage() {
  const trip = useTrip();
  const { updateTrip, apiKey } = useStore();
  const [filter, setFilter] = useState<'all' | 'saved' | number>('all');
  const [editing, setEditing] = useState<Place | null>(null);
  const [adding, setAdding] = useState(false);
  const onSelect = useCallback((p: Place) => setEditing(p), []);

  const points = useMemo<MapPoint[]>(() => {
    if (!trip) return [];
    const out: MapPoint[] = [];
    tripDays(trip).forEach((d) => {
      if (filter !== 'all' && filter !== d.index) return;
      placesOfDay(trip, d.index).filter((p) => p.status !== 'skipped').forEach((p, i) => {
        out.push({ place: p, label: filter === 'all' ? `${d.index + 1}.${i + 1}` : String(i + 1), color: DAY_COLORS[d.index % DAY_COLORS.length], group: `d${d.index}` });
      });
    });
    if (filter === 'all' || filter === 'saved') {
      trip.places.filter((p) => p.day == null).forEach((p) => out.push({ place: p, label: '★', color: '#7c867e', group: `s${p.id}` }));
    }
    return out;
  }, [trip, filter]);

  if (!trip) return <NotFound />;
  const days = tripDays(trip);
  const center = trip.destLat != null ? { lat: trip.destLat, lng: trip.destLng! } : undefined;
  const missing = trip.places.filter((p) => p.lat == null).length;
  const dayList = typeof filter === 'number' ? placesOfDay(trip, filter).filter((p) => p.status !== 'skipped') : [];
  const routeUrl = typeof filter === 'number' ? mapsDayRouteUrl(dayList) : null;

  return (
    <div className="page">
      <TopBar title="Bản đồ chuyến đi" sub={`${points.length} điểm trên bản đồ${apiKey ? ' · Google Maps' : ' · OpenStreetMap'}`} back={`/trip/${trip.id}`}
        actions={<button className="icon-btn" onClick={() => setAdding(true)} aria-label="Tìm & lưu địa điểm"><Search size={19} /></button>} />

      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={`chip outline ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>Tất cả</button>
        {days.map((d) => (
          <button key={d.index} className={`chip outline ${filter === d.index ? 'active' : ''}`} onClick={() => setFilter(d.index)}>
            <span style={{ width: 8, height: 8, borderRadius: 9, background: DAY_COLORS[d.index % DAY_COLORS.length] }} />Ngày {d.index + 1}
          </button>
        ))}
        <button className={`chip outline ${filter === 'saved' ? 'active' : ''}`} onClick={() => setFilter('saved')}>★ Đã lưu</button>
      </div>

      <div className="grid grid-desk-main">
        <div className="map-box"><MapView points={points} onSelect={onSelect} center={center} /></div>

        <div className="col">
          {missing > 0 && (
            <div className="alert info small">{missing} địa điểm chưa có toạ độ – mở địa điểm và dùng ô “Tìm & điền tự động” để ghim lên bản đồ.</div>
          )}
          {typeof filter === 'number' ? (
            <div className="card">
              <div className="row between" style={{ marginBottom: 8 }}>
                <div className="card-title">Lộ trình ngày {filter + 1}</div>
                {routeUrl && <a className="link-btn small" href={routeUrl} target="_blank" rel="noreferrer"><Navigation size={14} />Google Maps</a>}
              </div>
              {dayList.length === 0 && <div className="small muted">Chưa có điểm nào.</div>}
              {dayList.map((p, i) => {
                const next = dayList[i + 1];
                const tr = next ? getTravel(trip, p, next) : null;
                return (
                  <div key={p.id}>
                    <button className="row" style={{ background: 'none', border: 0, padding: '8px 0', width: '100%', textAlign: 'left' }} onClick={() => setEditing(p)}>
                      <span className="avatar" style={{ background: DAY_COLORS[filter % DAY_COLORS.length], width: 26, height: 26, fontSize: 11 }}>{i + 1}</span>
                      <span className="grow">
                        <span className="small" style={{ fontWeight: 600 }}>{p.name}</span>
                        <span className="xs muted" style={{ display: 'block' }}>{p.start ?? '--:--'} · {PLACE_TYPES[p.type].label}</span>
                      </span>
                    </button>
                    {tr && <div className="xs muted" style={{ paddingLeft: 36, paddingBottom: 4 }}>↓ {(tr.meters / 1000).toFixed(1)} km · {fmtDuration(tr.minutes)}{tr.source === 'estimate' ? ' (ước tính)' : ''}</div>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 8 }}>Chú thích</div>
              {days.map((d) => (
                <div key={d.index} className="row small" style={{ padding: '4px 0' }}>
                  <span style={{ width: 12, height: 12, borderRadius: 9, background: DAY_COLORS[d.index % DAY_COLORS.length] }} />
                  Ngày {d.index + 1} · {trip.dayTitles[d.index] ?? ''} <span className="muted">({placesOfDay(trip, d.index).length})</span>
                </div>
              ))}
              <div className="row small" style={{ padding: '4px 0' }}><span style={{ width: 12, height: 12, borderRadius: 9, background: '#7c867e' }} />Địa điểm đã lưu</div>
            </div>
          )}
          <button className="btn secondary" onClick={() => setAdding(true)}><Plus size={17} />Tìm & lưu địa điểm mới</button>
        </div>
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Tìm địa điểm">
        <PlaceSearch bias={center} onPick={(r) => {
          const p = applyResult(blankPlace(typeof filter === 'number' ? filter : null), r);
          updateTrip(trip.id, (t) => { t.places.push(p); });
          toast(`Đã lưu “${p.name}”`);
          setAdding(false);
          setEditing(p);
        }} />
      </Sheet>
      <PlaceSheet trip={trip} place={editing} onClose={() => setEditing(null)} />
    </div>
  );
}
