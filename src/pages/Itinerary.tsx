import { useMemo, useState } from 'react';
import {
  AlertTriangle, Bookmark, Car, CheckCircle2, Circle, MapPin, Navigation, Pencil, Plus, Route, SkipForward, Star,
} from 'lucide-react';
import { useStore } from '../store';
import { TopBar, useTrip } from '../components/Layout';
import { NotFound } from './Dashboard';
import { PlaceSheet, blankPlace } from '../components/PlaceSheet';
import { Empty, toast } from '../components/ui';
import { PLACE_STATUS, PLACE_TYPES, weatherLabel } from '../lib/constants';
import {
  checkDay, fmtDate, fmtDuration, fmtMoney, getTravel, mapsDayRouteUrl, placeCost, placesOfDay, timeToMin, travelKey, tripDays, tripPhase,
} from '../lib/utils';
import { computeRoute } from '../lib/google';
import type { Place, PlaceStatus } from '../types';

const nextStatus: Record<PlaceStatus, PlaceStatus> = { todo: 'done', done: 'skipped', skipped: 'todo' };

export default function Itinerary() {
  const trip = useTrip();
  const { updateTrip, apiKey, state } = useStore();
  const ph = trip ? tripPhase(trip) : null;
  const [day, setDay] = useState<number | 'saved'>(ph?.phase === 'ongoing' ? ph.dayIndex : 0);
  const [editing, setEditing] = useState<Place | null>(null);
  const [routing, setRouting] = useState(false);

  const days = useMemo(() => (trip ? tripDays(trip) : []), [trip]);
  if (!trip) return <NotFound />;

  const isSaved = day === 'saved';
  const stops = isSaved ? trip.places.filter((p) => p.day == null) : placesOfDay(trip, day);
  const warnings = isSaved ? [] : checkDay(trip, day);
  const warnOf = (id: string) => warnings.filter((w) => w.placeId === id);
  const people = trip.members.length;
  const dayCost = stops.filter((p) => p.status !== 'skipped').reduce((s, p) => s + placeCost(p, people), 0);
  const w = !isSaved ? trip.weather?.[day] : undefined;
  const routeUrl = !isSaved ? mapsDayRouteUrl(stops.filter((p) => p.status !== 'skipped')) : null;

  const setStatus = (p: Place) => updateTrip(trip.id, (t) => {
    const x = t.places.find((y) => y.id === p.id);
    if (x) x.status = nextStatus[x.status];
  });

  const computeDayRoutes = async () => {
    if (isSaved) return;
    const list = stops.filter((p) => p.status !== 'skipped' && p.lat != null);
    if (list.length < 2) { toast('Cần ít nhất 2 địa điểm có toạ độ'); return; }
    setRouting(true);
    try {
      const results = await Promise.all(list.slice(0, -1).map(async (a, i) => {
        const b = list[i + 1];
        return [travelKey(a, b), await computeRoute(a, b, apiKey, state.settings.travelMode)] as const;
      }));
      updateTrip(trip.id, (t) => { results.forEach(([k, v]) => { t.travelCache[k] = v; }); });
      toast('Đã cập nhật thời gian di chuyển từ Google');
    } catch (e) { toast((e as Error).message); } finally { setRouting(false); }
  };

  return (
    <div className="page">
      <TopBar title="Lịch trình" sub={`${trip.name} · ${days.length} ngày`} back={`/trip/${trip.id}`}
        actions={<button className="icon-btn" aria-label="Thêm hoạt động" onClick={() => setEditing(blankPlace(isSaved ? null : day))}><Plus size={20} /></button>} />

      <div className="day-tabs">
        {days.map((d) => {
          const hasWarn = checkDay(trip, d.index).length > 0;
          return (
            <button key={d.index} className={`day-tab ${day === d.index ? 'active' : ''}`} onClick={() => setDay(d.index)}>
              <div className="d">{fmtDate(d.iso, true).split(',')[0]}</div>
              <div className="n">{d.index + 1}</div>
              <div className="d">{fmtDate(d.iso)}</div>
              {hasWarn && <div className="dot" />}
            </button>
          );
        })}
        <button className={`day-tab ${isSaved ? 'active' : ''}`} onClick={() => setDay('saved')}>
          <div className="d">Đã lưu</div>
          <div className="n"><Bookmark size={18} style={{ marginTop: 4 }} /></div>
          <div className="d">{trip.places.filter((p) => p.day == null).length} nơi</div>
        </button>
      </div>

      <div className="grid grid-desk-main" style={{ marginTop: 14 }}>
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            {isSaved ? (
              <>
                <div className="card-title serif" style={{ fontSize: 19, fontWeight: 500 }}>Địa điểm đã lưu</div>
                <div className="small muted">Quán ăn, chỗ chơi, khách sạn muốn ghé – chưa xếp vào ngày nào.</div>
              </>
            ) : (
              <>
                <div className="xs muted">Ngày {day + 1} · {fmtDate(days[day].iso, true)}</div>
                <DayTitle value={trip.dayTitles[day] ?? ''} onChange={(v) => updateTrip(trip.id, (t) => { t.dayTitles[day] = v; })} />
                <div className="row wrap small" style={{ marginTop: 8, gap: 14 }}>
                  <span className="row" style={{ gap: 6 }}><MapPin size={14} className="green" />{stops.length} hoạt động</span>
                  <span className="row" style={{ gap: 6 }}>💰 {fmtMoney(dayCost)}</span>
                  {w && <span className="row" style={{ gap: 6 }}>{weatherLabel(w.code).emoji} {w.tMin}–{w.tMax}°</span>}
                </div>
              </>
            )}
          </div>

          {stops.length === 0 && (
            <div className="card"><Empty emoji="🗓️" title="Chưa có hoạt động nào">Bấm “Thêm hoạt động” để lên kế hoạch.</Empty></div>
          )}

          <div className={isSaved ? 'col' : 'timeline'}>
            {stops.map((p, i) => {
              const ws = warnOf(p.id);
              const prev = stops[i - 1];
              const tr = !isSaved && prev && prev.status !== 'skipped' && p.status !== 'skipped' ? getTravel(trip, prev, p) : null;
              const gap = prev ? (timeToMin(p.start) ?? 0) - (timeToMin(prev.end ?? prev.start) ?? 0) : 0;
              return (
                <div key={p.id} className="tl-item">
                  {tr && (
                    <div className={`tl-travel ${tr.minutes > gap ? 'bad' : ''}`}>
                      <Car size={13} /> {fmtDuration(tr.minutes)} · {(tr.meters / 1000).toFixed(1)} km
                      {tr.source === 'estimate' && <span className="xs">(ước tính)</span>}
                    </div>
                  )}
                  {!isSaved && (
                    <span className={`tl-node ${p.status}`}>{p.status === 'done' ? '✓' : i + 1}</span>
                  )}
                  <article className={`card stop ${p.status}`} onClick={() => setEditing(p)}>
                    <div className="row" style={{ alignItems: 'flex-start' }}>
                      <div className="grow">
                        <div className="row between">
                          <span className="time">{p.start ? `${p.start}${p.end ? ` – ${p.end}` : ''}` : isSaved ? '' : 'Chưa đặt giờ'}</span>
                          <span className="badge" style={{ background: PLACE_TYPES[p.type].color + '1f', color: PLACE_TYPES[p.type].color }}>
                            {PLACE_TYPES[p.type].emoji} {PLACE_TYPES[p.type].label}
                          </span>
                        </div>
                        <div className="name">{p.name}</div>
                        {(p.address || p.note) && (
                          <div className="meta">{[p.address, p.note && `Ghi chú: ${p.note}`].filter(Boolean).join(' · ')}</div>
                        )}
                        <div className="row wrap small" style={{ marginTop: 8, gap: 8 }}>
                          {p.cost ? <span className="muted">Dự kiến: {fmtMoney(p.cost)}{p.costPer === 'person' ? '/người' : ''}</span> : null}
                          {p.rating != null && <span className="muted row" style={{ gap: 3 }}><Star size={12} fill="#e1a93a" color="#e1a93a" />{p.rating}</span>}
                          {p.memory?.stars ? <span className="badge amber">Đánh giá {p.memory.stars}★</span> : null}
                        </div>
                        {ws.map((wn, k) => (
                          <div key={k} className="warn-line"><AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />{wn.message}</div>
                        ))}
                      </div>
                    </div>
                    <div className="row" style={{ marginTop: 10, gap: 8 }} onClick={(e) => e.stopPropagation()}>
                      <button className={`btn sm ${p.status === 'done' ? '' : 'secondary'}`} onClick={() => setStatus(p)} title="Đổi trạng thái">
                        {p.status === 'done' ? <CheckCircle2 size={15} /> : p.status === 'skipped' ? <SkipForward size={15} /> : <Circle size={15} />}
                        {PLACE_STATUS[p.status].label}
                      </button>
                      {(p.lat != null || p.address) && (
                        <a className="btn soft sm" href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat != null ? `${p.lat},${p.lng}` : encodeURIComponent(p.address!)}${p.googlePlaceId ? `&destination_place_id=${p.googlePlaceId}` : ''}`} target="_blank" rel="noreferrer">
                          <Navigation size={15} />Chỉ đường
                        </a>
                      )}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>

          <button className="link-btn" style={{ marginTop: 6 }} onClick={() => setEditing(blankPlace(isSaved ? null : day))}>
            <Plus size={18} />Thêm hoạt động
          </button>
        </div>

        {!isSaved && (
          <aside className="col">
            <div className="card">
              <div className="card-title row" style={{ gap: 8 }}><Route size={17} className="green" />Di chuyển trong ngày</div>
              <p className="small muted" style={{ margin: '6px 0 12px' }}>
                {apiKey
                  ? 'Bấm nút dưới để lấy thời gian thực tế từ Google Routes; chưa cập nhật thì app ước tính theo khoảng cách.'
                  : 'Đang ước tính theo khoảng cách. Thêm Google Maps API key ở Cài đặt để tính chính xác.'}
              </p>
              <div className="col" style={{ gap: 8 }}>
                {apiKey && (
                  <button className="btn soft" onClick={computeDayRoutes} disabled={routing}>
                    <Car size={16} />{routing ? 'Đang tính…' : 'Tính bằng Google Routes'}
                  </button>
                )}
                {routeUrl && <a className="btn secondary" href={routeUrl} target="_blank" rel="noreferrer"><Navigation size={16} />Mở lộ trình ngày trên Google Maps</a>}
              </div>
            </div>
            <div className="card">
              <div className="card-title row" style={{ gap: 8 }}><AlertTriangle size={17} color="var(--amber)" />Kiểm tra lịch trình</div>
              {warnings.length === 0
                ? <div className="small muted" style={{ marginTop: 8 }}>Ổn rồi! Không trùng giờ, đủ thời gian di chuyển. ✅</div>
                : <ul className="small" style={{ paddingLeft: 18, margin: '8px 0 0' }}>
                  {warnings.map((wn, i) => <li key={i} style={{ marginBottom: 6 }}><b>{stops.find((s) => s.id === wn.placeId)?.name}:</b> {wn.message}</li>)}
                </ul>}
            </div>
          </aside>
        )}
      </div>

      <PlaceSheet trip={trip} place={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function DayTitle({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value);
  if (edit) {
    return (
      <form onSubmit={(e) => { e.preventDefault(); onChange(v); setEdit(false); }} className="row" style={{ marginTop: 4 }}>
        <input className="input" autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={() => { onChange(v); setEdit(false); }} placeholder="VD: Khám phá Đà Lạt" />
      </form>
    );
  }
  return (
    <button className="row" style={{ background: 'none', border: 0, padding: 0, marginTop: 2 }} onClick={() => { setV(value); setEdit(true); }}>
      <span className="serif" style={{ fontSize: 21, fontWeight: 500 }}>{value || 'Đặt tên cho ngày này'}</span>
      <Pencil size={14} className="muted" />
    </button>
  );
}
