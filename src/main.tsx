import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import './styles.css';
import { StoreProvider, useStore } from './store';
import { Shell } from './components/Layout';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Itinerary from './pages/Itinerary';
import MapPage from './pages/MapPage';
import Packing from './pages/Packing';
import Outfits from './pages/Outfits';
import Expenses from './pages/Expenses';
import Settings from './pages/Settings';

function App() {
  const { ready } = useStore();
  if (!ready) return <div className="page muted" style={{ paddingTop: 80, textAlign: 'center' }}>Đang mở TripFun…</div>;
  return (
    // HashRouter: chạy được trên GitHub Pages, file tĩnh và WebView (Capacitor) không cần cấu hình server.
    <HashRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="settings" element={<Settings />} />
          <Route path="trip/:tripId">
            <Route index element={<Dashboard />} />
            <Route path="itinerary" element={<Itinerary />} />
            <Route path="map" element={<MapPage />} />
            <Route path="packing" element={<Packing />} />
            <Route path="outfits" element={<Outfits />} />
            <Route path="expenses" element={<Expenses />} />
          </Route>
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider><App /></StoreProvider>
  </StrictMode>,
);
