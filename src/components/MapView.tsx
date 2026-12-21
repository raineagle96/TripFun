import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Place } from '../types';
import { loadGoogleMaps } from '../lib/google';
import { useStore } from '../store';

export interface MapPoint { place: Place; label: string; color: string; group: string }

/** Bản đồ hiển thị toàn bộ địa điểm. Có key → Google Maps JS, không có → Leaflet + OpenStreetMap. */
export function MapView({ points, onSelect, center }: {
  points: MapPoint[]; onSelect: (p: Place) => void; center?: { lat: number; lng: number };
}) {
  const { apiKey } = useStore();
  const [googleFailed, setGoogleFailed] = useState(false);
  return apiKey && !googleFailed
    ? <GoogleMap points={points} onSelect={onSelect} center={center} apiKey={apiKey} onFail={() => setGoogleFailed(true)} />
    : <LeafletMap points={points} onSelect={onSelect} center={center} />;
}

const valid = (pts: MapPoint[]) => pts.filter((p) => p.place.lat != null && p.place.lng != null);
const groupsOf = (pts: MapPoint[]) => {
  const g: Record<string, MapPoint[]> = {};
  pts.forEach((p) => { (g[p.group] ||= []).push(p); });
  return Object.values(g);
};

function LeafletMap({ points, onSelect, center }: { points: MapPoint[]; onSelect: (p: Place) => void; center?: { lat: number; lng: number } }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: false }).setView([center?.lat ?? 16, center?.lng ?? 107.5], center ? 12 : 5);
    L.control.zoom({ position: 'bottomright' }).addTo(map.current);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; OpenStreetMap',
    }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current;
    const lg = layer.current;
    if (!m || !lg) return;
    lg.clearLayers();
    const pts = valid(points);
    groupsOf(pts).forEach((g) => {
      if (g.length > 1) {
        L.polyline(g.map((p) => [p.place.lat!, p.place.lng!] as [number, number]), {
          color: g[0].color, weight: 3, dashArray: '6 8', opacity: .8,
        }).addTo(lg);
      }
    });
    pts.forEach((p) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="map-pin" style="background:${p.color}"><span>${p.label}</span></div>`,
        iconSize: [30, 30], iconAnchor: [15, 36],
      });
      L.marker([p.place.lat!, p.place.lng!], { icon, title: p.place.name })
        .on('click', () => onSelect(p.place))
        .bindTooltip(p.place.name, { direction: 'top', offset: [12, -28] })
        .addTo(lg);
    });
    if (pts.length) m.fitBounds(L.latLngBounds(pts.map((p) => [p.place.lat!, p.place.lng!])), { padding: [48, 48], maxZoom: 15 });
    setTimeout(() => m.invalidateSize(), 50);
  }, [points, onSelect]);

  return <div ref={el} style={{ position: 'absolute', inset: 0 }} />;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function GoogleMap({ points, onSelect, center, apiKey, onFail }: {
  points: MapPoint[]; onSelect: (p: Place) => void; center?: { lat: number; lng: number }; apiKey: string; onFail: () => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const overlays = useRef<any[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    loadGoogleMaps(apiKey).then((g: any) => {
      if (!alive || !el.current) return;
      map.current = new g.maps.Map(el.current, {
        center: center ?? { lat: 16, lng: 107.5 }, zoom: center ? 12 : 5,
        disableDefaultUI: true, zoomControl: true, gestureHandling: 'greedy',
        styles: [{ featureType: 'poi', stylers: [{ visibility: 'simplified' }] }],
      });
      setReady(true);
    }).catch(onFail);
    return () => { alive = false; };
  }, [apiKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const g = (window as any).google;
    if (!ready || !g || !map.current) return;
    overlays.current.forEach((o) => o.setMap(null));
    overlays.current = [];
    const pts = valid(points);
    const bounds = new g.maps.LatLngBounds();
    groupsOf(pts).forEach((grp) => {
      if (grp.length < 2) return;
      overlays.current.push(new g.maps.Polyline({
        map: map.current, path: grp.map((p) => ({ lat: p.place.lat, lng: p.place.lng })),
        strokeOpacity: 0, icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: .9, strokeColor: grp[0].color, scale: 3 }, offset: '0', repeat: '14px' }],
      }));
    });
    pts.forEach((p) => {
      const pos = { lat: p.place.lat, lng: p.place.lng };
      bounds.extend(pos);
      const mk = new g.maps.Marker({
        map: map.current, position: pos, title: p.place.name,
        label: { text: p.label, color: '#fff', fontWeight: '700', fontSize: '12px' },
        icon: { path: g.maps.SymbolPath.CIRCLE, scale: 14, fillColor: p.color, fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
      });
      mk.addListener('click', () => onSelect(p.place));
      overlays.current.push(mk);
    });
    if (pts.length > 1) map.current.fitBounds(bounds, 56);
    else if (pts.length === 1) { map.current.setCenter(bounds.getCenter()); map.current.setZoom(15); }
  }, [ready, points, onSelect]);

  return <div ref={el} style={{ position: 'absolute', inset: 0 }} />;
}
