import { useState } from 'react';
import { Plus, RotateCcw, Shirt, Trash2, Wand2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../store';
import { GearSwitch, TopBar, useTrip } from '../components/Layout';
import { NotFound } from './Dashboard';
import { CheckBox, Progress, Ring, toast } from '../components/ui';
import { PACKING_CATEGORIES, PACKING_TEMPLATE } from '../lib/constants';
import { uid } from '../lib/utils';
import type { PackingCategory } from '../types';

export default function Packing() {
  const trip = useTrip();
  const { updateTrip } = useStore();
  const [adding, setAdding] = useState<PackingCategory | null>(null);
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [hidePacked, setHidePacked] = useState(false);
  if (!trip) return <NotFound />;

  const packed = trip.packing.filter((p) => p.packed).length;
  const pct = trip.packing.length ? (packed / trip.packing.length) * 100 : 0;
  const cats = Object.keys(PACKING_CATEGORIES) as PackingCategory[];
  const clothesFromOutfit = trip.clothes.length;

  const add = (cat: PackingCategory) => {
    if (!name.trim()) return;
    updateTrip(trip.id, (t) => { t.packing.push({ id: uid(), category: cat, name: name.trim(), qty: Math.max(1, qty), packed: false }); });
    setName(''); setQty(1);
  };
  const toggle = (id: string) => updateTrip(trip.id, (t) => { const x = t.packing.find((p) => p.id === id); if (x) x.packed = !x.packed; });
  const remove = (id: string) => updateTrip(trip.id, (t) => { t.packing = t.packing.filter((p) => p.id !== id); });
  const addTemplate = () => updateTrip(trip.id, (t) => {
    let n = 0;
    cats.forEach((c) => PACKING_TEMPLATE[c].forEach((nm) => {
      if (!t.packing.some((p) => p.name.toLowerCase() === nm.toLowerCase())) { t.packing.push({ id: uid(), category: c, name: nm, qty: 1, packed: false }); n++; }
    }));
    toast(n ? `Đã thêm ${n} món gợi ý` : 'Checklist đã đủ món gợi ý');
  });
  const syncClothes = () => updateTrip(trip.id, (t) => {
    let n = 0;
    t.clothes.forEach((c) => {
      const cat: PackingCategory = c.kind === 'shoes' ? 'shoes' : 'clothes';
      const existing = t.packing.find((p) => p.name === c.name);
      if (existing) { existing.packed = c.prepared; return; }
      t.packing.push({ id: uid(), category: cat, name: c.name, qty: 1, packed: c.prepared }); n++;
    });
    toast(n ? `Đã thêm ${n} món từ Outfit` : 'Đã đồng bộ trạng thái từ Outfit');
  });

  return (
    <div className="page">
      <TopBar title="Hành lý" sub={trip.name} back={`/trip/${trip.id}`} />
      <GearSwitch tripId={trip.id} active="packing" />

      <div className="grid grid-desk-main">
        <div className="col" style={{ gap: 14 }}>
          {cats.map((c) => {
            const items = trip.packing.filter((p) => p.category === c);
            const done = items.filter((p) => p.packed).length;
            const shown = hidePacked ? items.filter((p) => !p.packed) : items;
            return (
              <section key={c} className="card">
                <div className="row between">
                  <div className="row"><span style={{ fontSize: 20 }}>{PACKING_CATEGORIES[c].emoji}</span><span className="card-title">{PACKING_CATEGORIES[c].label}</span></div>
                  <span className={`badge ${items.length && done === items.length ? '' : 'gray'}`}>{done}/{items.length}</span>
                </div>
                {items.length > 0 && <div style={{ margin: '10px 0 4px' }}><Progress value={items.length ? (done / items.length) * 100 : 0} /></div>}
                <div>
                  {shown.map((p) => (
                    <div key={p.id} className={`pack-item ${p.packed ? 'packed' : ''}`}>
                      <CheckBox on={p.packed} onClick={() => toggle(p.id)} label={p.name} />
                      <span className="nm grow" onClick={() => toggle(p.id)} style={{ cursor: 'pointer' }}>{p.name}</span>
                      {p.qty > 1 && <span className="qty">×{p.qty}</span>}
                      <button className="icon-btn sm ghost" onClick={() => remove(p.id)} aria-label={`Xoá ${p.name}`}><Trash2 size={15} className="muted" /></button>
                    </div>
                  ))}
                </div>
                {adding === c ? (
                  <form className="row" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); add(c); }}>
                    <input className="input grow" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên món đồ" />
                    <input className="input" style={{ width: 64 }} type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} aria-label="Số lượng" />
                    <button className="btn sm" style={{ height: 46 }}>Thêm</button>
                  </form>
                ) : (
                  <button className="link-btn small" style={{ marginTop: 8 }} onClick={() => { setAdding(c); setName(''); }}><Plus size={15} />Thêm món</button>
                )}
              </section>
            );
          })}
        </div>

        <aside className="col" style={{ position: 'sticky', top: 20 }}>
          <div className="card row">
            <Ring value={pct} />
            <div>
              <div className="card-title">Tình trạng chuẩn bị</div>
              <div className="small muted">{packed}/{trip.packing.length} món đã xếp vào vali</div>
            </div>
          </div>
          <div className="card col" style={{ gap: 10 }}>
            <button className="btn soft" onClick={addTemplate}><Wand2 size={16} />Thêm món gợi ý</button>
            {clothesFromOutfit > 0 && <button className="btn secondary" onClick={syncClothes}><Shirt size={16} />Lấy quần áo từ Outfit ({clothesFromOutfit})</button>}
            <button className="btn secondary" onClick={() => setHidePacked(!hidePacked)}>{hidePacked ? 'Hiện cả món đã xếp' : 'Ẩn món đã xếp'}</button>
            <button className="btn secondary" onClick={() => {
              if (confirm('Bỏ đánh dấu tất cả (dùng khi soạn đồ chiều về)?')) updateTrip(trip.id, (t) => { t.packing.forEach((p) => { p.packed = false; }); });
            }}><RotateCcw size={16} />Bỏ đánh dấu tất cả</button>
            <Link to={`/trip/${trip.id}/outfits`} className="link-btn small hide-mobile"><Shirt size={14} />Sang Outfit Planner</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
