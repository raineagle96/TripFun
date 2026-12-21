import { useState } from 'react';
import { Download, Eye, EyeOff, KeyRound, RotateCcw, Upload } from 'lucide-react';
import { useStore } from '../store';
import { TopBar } from '../components/Layout';
import { Field, toast } from '../components/ui';
import { envApiKey } from '../lib/google';
import { demoTrip } from '../lib/seed';
import type { AppState, Settings as S } from '../types';

export default function Settings() {
  const { state, updateSettings, replaceAll, addTrip } = useStore();
  const [show, setShow] = useState(false);
  const [key, setKey] = useState(state.settings.googleApiKey);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `tripfun-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text()) as AppState;
      if (!Array.isArray(data.trips)) throw new Error();
      if (!confirm(`Khôi phục ${data.trips.length} chuyến đi? Dữ liệu hiện tại sẽ bị thay thế.`)) return;
      replaceAll({ ...data, settings: { ...state.settings, ...data.settings } });
      toast('Đã khôi phục dữ liệu');
    } catch { toast('File không hợp lệ'); }
  };

  return (
    <div className="page">
      <TopBar title="Cài đặt" back="/" />
      <div className="grid grid-desk-2">
        <section className="card form">
          <div className="card-title row" style={{ gap: 8 }}><KeyRound size={18} className="green" />Google Maps Platform</div>
          <p className="small muted" style={{ margin: 0 }}>
            Bật <b>Places API (New)</b>, <b>Routes API</b> và <b>Maps JavaScript API</b> trong Google Cloud Console, tạo API key và
            giới hạn theo HTTP referrer (domain của bạn). Key chỉ lưu trên thiết bị này.
          </p>
          <Field label="API key">
            <div className="row">
              <input className="input grow" type={show ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)}
                placeholder={envApiKey ? 'Đang dùng key từ biến môi trường' : 'AIza…'} autoComplete="off" />
              <button className="icon-btn sm" onClick={() => setShow(!show)} aria-label={show ? 'Ẩn' : 'Hiện'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
            </div>
          </Field>
          <Field label="Phương tiện khi tính thời gian di chuyển">
            <select className="select" value={state.settings.travelMode} onChange={(e) => updateSettings({ travelMode: e.target.value as S['travelMode'] })}>
              <option value="TWO_WHEELER">Xe máy</option>
              <option value="DRIVE">Ô tô</option>
              <option value="WALK">Đi bộ</option>
            </select>
          </Field>
          <button className="btn" onClick={() => { updateSettings({ googleApiKey: key.trim() }); toast(key.trim() ? 'Đã lưu API key' : 'Đã xoá API key'); }}>Lưu</button>
          <div className="xs muted">Không có key: app vẫn chạy với OpenStreetMap (tìm địa chỉ, toạ độ, bản đồ), chỉ thiếu giờ mở cửa, đánh giá và thời gian di chuyển thực tế.</div>
        </section>

        <section className="card form">
          <div className="card-title">Dữ liệu</div>
          <p className="small muted" style={{ margin: 0 }}>Dữ liệu lưu ngay trên trình duyệt (IndexedDB). Nên sao lưu định kỳ hoặc trước khi đổi máy.</p>
          <button className="btn secondary" onClick={exportData}><Download size={17} />Sao lưu ra file JSON</button>
          <label className="btn secondary"><Upload size={17} />Khôi phục từ file
            <input type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
          </label>
          <button className="btn soft" onClick={() => { addTrip(demoTrip()); toast('Đã thêm chuyến đi mẫu Đà Lạt'); }}><RotateCcw size={17} />Thêm chuyến đi mẫu</button>
          <div className="xs muted">TripFun v0.1 · {state.trips.length} chuyến đi</div>
        </section>
      </div>
    </div>
  );
}
