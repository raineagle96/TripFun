import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useMatch, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, CalendarDays, Compass, House, Luggage, Map, Settings, Shirt, Wallet, LayoutDashboard,
} from 'lucide-react';
import { useStore } from '../store';
import type { Trip } from '../types';
import { ToastHost } from './ui';

export function useTrip(): Trip | undefined {
  const { tripId } = useParams();
  return useStore().getTrip(tripId);
}

const tripLinks = [
  { to: '', label: 'Tổng quan', icon: LayoutDashboard, end: true },
  { to: 'itinerary', label: 'Lịch trình', icon: CalendarDays },
  { to: 'map', label: 'Bản đồ', icon: Map },
  { to: 'packing', label: 'Hành lý', icon: Luggage },
  { to: 'outfits', label: 'Outfit', icon: Shirt },
  { to: 'expenses', label: 'Chi phí', icon: Wallet },
];

export function Shell() {
  // Shell là layout cha nên không đọc được :tripId bằng useParams → dùng useMatch.
  const tripId = useMatch('/trip/:tripId/*')?.params.tripId;
  const { state } = useStore();
  const { pathname } = useLocation();
  const trip = state.trips.find((t) => t.id === tripId);
  const base = trip ? `/trip/${trip.id}` : '';
  const link = (to: string) => (to ? `${base}/${to}` : base);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-logo"><Compass size={19} /></span>TripFun</div>
        <NavLink to="/" end className="side-link"><House size={19} />Chuyến đi của tôi</NavLink>
        {trip && (
          <>
            <div className="side-section ellipsis">{trip.name}</div>
            {tripLinks.map((l) => (
              <NavLink key={l.label} to={link(l.to)} end={l.end} className="side-link"><l.icon size={19} />{l.label}</NavLink>
            ))}
          </>
        )}
        <div style={{ flex: 1 }} />
        <NavLink to="/settings" className="side-link"><Settings size={19} />Cài đặt</NavLink>
      </aside>

      <main className="main"><Outlet /></main>

      <nav className="bottom-nav" aria-label="Điều hướng">
        {trip ? (
          <>
            <NavLink to={link('')} end><LayoutDashboard size={22} />Tổng quan</NavLink>
            <NavLink to={link('itinerary')}><CalendarDays size={22} />Lịch trình</NavLink>
            <NavLink to={link('map')}><Map size={22} />Bản đồ</NavLink>
            <NavLink to={link('packing')} className={({ isActive }) => (isActive || pathname.endsWith('/outfits') ? 'active' : '')}>
              <Luggage size={22} />Đồ đạc
            </NavLink>
            <NavLink to={link('expenses')}><Wallet size={22} />Chi phí</NavLink>
          </>
        ) : (
          <>
            <NavLink to="/" end><House size={22} />Chuyến đi</NavLink>
            <NavLink to="/settings"><Settings size={22} />Cài đặt</NavLink>
          </>
        )}
      </nav>
      <ToastHost />
    </div>
  );
}

export function TopBar({ title, sub, back, actions }: { title: string; sub?: string; back?: string | true; actions?: ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && (
        <button className="icon-btn" aria-label="Quay lại" onClick={() => (back === true ? nav(-1) : nav(back))}>
          <ArrowLeft size={20} />
        </button>
      )}
      <div className="grow">
        <h1 className="ellipsis">{title}</h1>
        {sub && <div className="sub ellipsis">{sub}</div>}
      </div>
      {actions}
    </header>
  );
}

/** Thanh chuyển giữa Hành lý ↔ Outfit (trên mobile gộp chung tab "Đồ đạc"). */
export function GearSwitch({ tripId, active }: { tripId: string; active: 'packing' | 'outfits' }) {
  return (
    <div className="seg hide-desktop" style={{ marginBottom: 16 }}>
      <NavLink to={`/trip/${tripId}/packing`} className={`chip ${active === 'packing' ? 'active' : ''}`}><Luggage size={16} />Hành lý</NavLink>
      <NavLink to={`/trip/${tripId}/outfits`} className={`chip ${active === 'outfits' ? 'active' : ''}`}><Shirt size={16} />Outfit</NavLink>
    </div>
  );
}
