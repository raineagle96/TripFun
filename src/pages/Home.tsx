import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Compass, Luggage, MapPin, Plus, Search, Settings, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { newTrip } from '../lib/seed';
import { addDays, fmtRange, toISODate, tripPhase, totals } from '../lib/utils';
import { geocode } from '../lib/weather';
import { Field, Sheet, toast } from '../components/ui';
import type { Trip } from '../types';

export const coverStyle = (t: Trip, i = 0) =>
  t.cover
    ? { backgroundImage: `url(${t.cover})` }
    : { background: ['linear-gradient(150deg,#7fa883,#2f5a37)', 'linear-gradient(150deg,#d6a35c,#8a5a2b)', 'linear-gradient(150deg,#7d8fc2,#3b4a7a)'][i % 3] };

export function phaseText(t: Trip) {
  const ph = tripPhase(t);
  if (ph.phase === 'upcoming') return `Còn ${ph.until} ngày`;
  if (ph.phase === 'ongoing') return `Đang đi · ngày ${ph.dayIndex + 1}`;
  return 'Đã kết thúc';
}

export default function Home() {
  const { state } = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const trips = useMemo(
    () => state.trips
      .filter((t) => `${t.name} ${t.destination}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [state.trips, q],
  );
  const next = state.trips.filter((t) => tripPhase(t).phase !== 'ended').sort((a, b) => a.startDate.localeCompare(b.startDate))[0];

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand hide-desktop" style={{ padding: 0 }}><span className="brand-logo"><Compass size={19} /></span>TripFun</div>
        <div className="grow" />
        <Link to="/settings" className="icon-btn hide-desktop" aria-label="Cài đặt"><Settings size={19} /></Link>
      </header>

      <section className="hero">
        <h1>Hành trình của bạn,<br /><em>gọn gàng</em><br />từ đầu đến cuối.</h1>
        <p>Lịch trình, địa điểm, hành lý, outfit và chi phí nhóm – tất cả trong một nơi.</p>
        <svg className="mountains" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden>
          <path d="M0 120 L0 80 L60 50 L110 75 L170 20 L230 70 L280 45 L340 78 L400 40 L400 120Z" fill="#9db897" opacity=".55" />
          <path d="M0 120 L0 95 L80 70 L150 92 L220 60 L300 95 L360 75 L400 88 L400 120Z" fill="#6f966f" opacity=".7" />
        </svg>
      </section>
      <div className="search hero-search">
        <Search size={19} className="muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm chuyến đi…" aria-label="Tìm chuyến đi" />
        <button className="icon-btn" style={{ background: 'var(--green)', color: '#fff', border: 0 }} onClick={() => setCreating(true)} aria-label="Tạo chuyến đi">
          <Plus size={20} />
        </button>
      </div>

      {next && (
        <>
          <div className="section-title"><h2>Thao tác nhanh</h2></div>
          <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { to: 'itinerary', icon: CalendarDays, label: 'Lịch trình' },
              { to: 'map', icon: MapPin, label: 'Bản đồ' },
              { to: 'packing', icon: Luggage, label: 'Hành lý' },
              { to: 'expenses', icon: Wallet, label: 'Chi phí' },
            ].map((a) => (
              <Link key={a.to} to={`/trip/${next.id}/${a.to}`} className="col" style={{ alignItems: 'center', gap: 6 }}>
                <span className="icon-btn" style={{ width: 58, height: 58, borderRadius: 18 }}><a.icon size={22} className="green" /></span>
                <span className="xs muted">{a.label}</span>
              </Link>
            ))}
          </div>
        </>
      )}

      <div className="section-title">
        <h2>Chuyến đi của tôi</h2>
        <button className="link-btn small" onClick={() => setCreating(true)}><Plus size={16} />Tạo mới</button>
      </div>
      <div className="grid grid-desk-3">
        {trips.map((t, i) => {
          const tt = totals(t);
          return (
            <button key={t.id} className="trip-card" style={{ border: 0, textAlign: 'left' }} onClick={() => nav(`/trip/${t.id}`)}>
              <div className="bg" style={coverStyle(t, i)} />
              <span className="badge" style={{ alignSelf: 'flex-start', marginBottom: 'auto', background: 'rgba(255,255,255,.9)' }}>{phaseText(t)}</span>
              <h3>{t.name}</h3>
              <div className="small" style={{ opacity: .9 }}>{t.destination} · {fmtRange(t.startDate, t.endDate)}</div>
              <div className="xs" style={{ opacity: .85, marginTop: 4 }}>{t.places.filter((p) => p.day != null).length} địa điểm · ngân sách {tt.budget.toLocaleString('vi-VN')}đ</div>
            </button>
          );
        })}
        {trips.length === 0 && (
          <div className="card"><div className="empty"><div className="emoji">🧳</div>Chưa có chuyến nào. Tạo chuyến đầu tiên nhé!</div></div>
        )}
      </div>

      <NewTripSheet open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

function NewTripSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addTrip } = useStore();
  const nav = useNavigate();
  const today = toISODate(new Date());
  const [f, setF] = useState({ name: '', destination: '', startDate: addDays(today, 14), endDate: addDays(today, 16), owner: 'Tôi' });
  const [busy, setBusy] = useState(false);
  const create = async () => {
    if (!f.name.trim() || !f.destination.trim()) { toast('Nhập tên chuyến và điểm đến nhé'); return; }
    if (f.endDate < f.startDate) { toast('Ngày kết thúc phải sau ngày bắt đầu'); return; }
    setBusy(true);
    const t = newTrip(f);
    const g = await geocode(f.destination.split(',')[0]).catch(() => null);
    if (g) { t.destLat = g.lat; t.destLng = g.lng; }
    addTrip(t);
    setBusy(false);
    onClose();
    nav(`/trip/${t.id}`);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Chuyến đi mới"
      footer={<button className="btn block" onClick={create} disabled={busy}>{busy ? 'Đang tạo…' : 'Tạo chuyến đi'}</button>}>
      <div className="form">
        <Field label="Tên chuyến đi"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="VD: Đà Lạt mùa sương" /></Field>
        <Field label="Điểm đến"><input className="input" value={f.destination} onChange={(e) => setF({ ...f, destination: e.target.value })} placeholder="VD: Đà Lạt" /></Field>
        <div className="form-2">
          <Field label="Ngày bắt đầu"><input className="input" type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} /></Field>
          <Field label="Ngày kết thúc"><input className="input" type="date" value={f.endDate} min={f.startDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} /></Field>
        </div>
        <Field label="Tên của bạn (thành viên đầu tiên)"><input className="input" value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })} /></Field>
        <div className="xs muted">Checklist hành lý mẫu sẽ được tạo sẵn, bạn chỉnh lại sau được.</div>
      </div>
    </Sheet>
  );
}
