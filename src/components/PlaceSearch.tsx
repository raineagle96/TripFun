import { useState } from 'react';
import { Loader2, MapPin, Search, Star } from 'lucide-react';
import { useStore } from '../store';
import { searchPlaces, type PlaceResult } from '../lib/google';

export function PlaceSearch({ onPick, bias, placeholder }: {
  onPick: (r: PlaceResult) => void;
  bias?: { lat: number; lng: number };
  placeholder?: string;
}) {
  const { apiKey } = useStore();
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [results, setResults] = useState<PlaceResult[] | null>(null);

  const run = async () => {
    if (!q.trim()) return;
    setLoading(true); setErr('');
    try { setResults(await searchPlaces(q, apiKey, bias)); }
    catch (e) { setErr((e as Error).message); setResults(null); }
    finally { setLoading(false); }
  };

  return (
    <div className="col">
      <form className="row" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <input className="input grow" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder ?? 'Tìm quán ăn, khách sạn, điểm tham quan…'} />
        <button className="btn sm" style={{ height: 46 }} disabled={loading} aria-label="Tìm">
          {loading ? <Loader2 size={18} className="spin" /> : <Search size={18} />}
        </button>
      </form>
      {!apiKey && (
        <div className="xs muted">Đang tìm qua OpenStreetMap. Thêm Google Maps API key ở Cài đặt để lấy giờ mở cửa & đánh giá.</div>
      )}
      {err && <div className="alert error">{err}</div>}
      {results && results.length === 0 && <div className="small muted">Không thấy kết quả nào.</div>}
      {results?.map((r, i) => (
        <button key={(r.googlePlaceId ?? '') + i} type="button" className="result" onClick={() => { onPick(r); setResults(null); setQ(''); }}>
          <div className="row" style={{ alignItems: 'flex-start' }}>
            <MapPin size={18} className="green" style={{ marginTop: 2, flexShrink: 0 }} />
            <div className="grow">
              <div style={{ fontWeight: 600 }}>{r.name}</div>
              <div className="xs muted">{r.address}</div>
              {r.rating != null && (
                <div className="xs row" style={{ gap: 4, marginTop: 4 }}>
                  <Star size={12} fill="#e1a93a" color="#e1a93a" /> {r.rating} · {r.reviewCount?.toLocaleString('vi-VN')} đánh giá
                  {r.openNow != null && <span className={`badge ${r.openNow ? '' : 'gray'}`}>{r.openNow ? 'Đang mở' : 'Đang đóng'}</span>}
                </div>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
