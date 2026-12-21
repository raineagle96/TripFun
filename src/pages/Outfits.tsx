import { useState } from 'react';
import { AlertTriangle, Camera, Plus, Shirt, Trash2 } from 'lucide-react';
import { useStore } from '../store';
import { GearSwitch, TopBar, useTrip } from '../components/Layout';
import { NotFound, useTripWeather } from './Dashboard';
import { CheckBox, Empty, Field, Sheet, toast } from '../components/ui';
import { ACTIVITIES, CLOTHING_KINDS, CLOTHING_PURPOSES, weatherLabel } from '../lib/constants';
import { compressImage, fmtDate, tripDays, uid } from '../lib/utils';
import type { ClothingItem, ClothingKind, ClothingPurpose, DayOutfit, DayWeather, Trip } from '../types';

function weatherHints(w: DayWeather | undefined, items: ClothingItem[], activity: string) {
  const hints: string[] = [];
  if (!w) return hints;
  const has = (pred: (c: ClothingItem) => boolean) => items.some(pred);
  if (w.tMin < 20 && !has((c) => c.kind === 'outer' || c.purpose === 'warm')) hints.push(`Sáng tối chỉ ~${w.tMin}° – nên thêm áo khoác.`);
  if (w.tMax >= 31 && has((c) => c.purpose === 'warm')) hints.push(`Trưa nóng ~${w.tMax}° – chọn đồ giữ ấm có thể cởi ra được.`);
  if ((w.rain ?? 0) >= 50 && !has((c) => c.purpose === 'rain')) hints.push('Khả năng mưa cao – mang áo mưa / giày chống nước.');
  if (/trekking/i.test(activity) && !has((c) => c.kind === 'shoes' && c.purpose === 'sport')) hints.push('Trekking nên mang giày thể thao / trekking.');
  if (/biển/i.test(activity) && !has((c) => c.purpose === 'beach')) hints.push('Đi biển – nhớ đồ bơi, dép.');
  return hints;
}

/** Phát hiện đồ trùng công năng & đồ không dùng ngày nào. */
function analyze(trip: Trip) {
  const used = new Set(trip.outfits.flatMap((o) => o.itemIds));
  const groups: Record<string, ClothingItem[]> = {};
  trip.clothes.forEach((c) => { (groups[`${c.kind}|${c.purpose}`] ||= []).push(c); });
  const nDays = tripDays(trip).length;
  const duplicates = Object.values(groups)
    .filter((g) => g.length >= 2 && g.some((c) => !used.has(c.id)))
    .map((g) => ({ items: g, unused: g.filter((c) => !used.has(c.id)) }));
  const overCount = Object.values(groups).filter((g) => g[0].kind === 'shoes' && g.length > 2);
  const unused = trip.clothes.filter((c) => !used.has(c.id));
  return { duplicates, unused, overCount, nDays };
}

export default function Outfits() {
  const trip = useTrip();
  const { updateTrip } = useStore();
  const [pickDay, setPickDay] = useState<number | null>(null);
  const [editItem, setEditItem] = useState<ClothingItem | null>(null);
  useTripWeather(trip);
  if (!trip) return <NotFound />;

  const days = tripDays(trip);
  const outfitOf = (d: number): DayOutfit => trip.outfits.find((o) => o.day === d) ?? { day: d, itemIds: [], activity: '' };
  const items = (ids: string[]) => ids.map((id) => trip.clothes.find((c) => c.id === id)).filter(Boolean) as ClothingItem[];
  const a = analyze(trip);
  const togglePrepared = (id: string) => updateTrip(trip.id, (t) => { const c = t.clothes.find((x) => x.id === id); if (c) c.prepared = !c.prepared; });

  return (
    <div className="page">
      <TopBar title="Outfit Planner" sub={trip.name} back={`/trip/${trip.id}`}
        actions={<button className="icon-btn" onClick={() => setEditItem({ id: uid(), name: '', kind: 'top', purpose: 'casual', prepared: false })} aria-label="Thêm món đồ"><Plus size={20} /></button>} />
      <GearSwitch tripId={trip.id} active="outfits" />

      <div className="grid grid-desk-main">
        <div className="col" style={{ gap: 14 }}>
          {days.map((d) => {
            const o = outfitOf(d.index);
            const its = items(o.itemIds);
            const w = trip.weather?.[d.index];
            const hints = weatherHints(w, its, o.activity);
            return (
              <section key={d.index} className="card">
                <div className="row between">
                  <div>
                    <div className="card-title">Ngày {d.index + 1} · {fmtDate(d.iso, true)}</div>
                    <div className="xs muted">{trip.dayTitles[d.index] ?? ''}{o.activity ? ` · ${o.activity}` : ''}</div>
                  </div>
                  {w && (
                    <div style={{ textAlign: 'right' }}>
                      <div>{weatherLabel(w.code).emoji} <b>{w.tMin}–{w.tMax}°</b></div>
                      <div className="xs muted">{w.source === 'last-year' ? 'cùng kỳ năm ngoái' : `mưa ${w.rain ?? 0}%`}</div>
                    </div>
                  )}
                </div>
                <div className="outfit-strip" style={{ marginTop: 12 }}>
                  {its.map((c) => (
                    <div key={c.id} className="outfit-piece">
                      <div className="ph" style={c.photo ? { backgroundImage: `url(${c.photo})` } : undefined}>{!c.photo && CLOTHING_KINDS[c.kind].emoji}</div>
                      <div className="ellipsis">{c.name}</div>
                    </div>
                  ))}
                  <button className="outfit-piece" style={{ background: 'none', border: 0, padding: 0 }} onClick={() => setPickDay(d.index)}>
                    <div className="ph" style={{ border: '1.5px dashed #c9d1c5', background: 'transparent' }}><Plus size={22} className="green" /></div>
                    <div>{its.length ? 'Đổi đồ' : 'Chọn đồ'}</div>
                  </button>
                </div>
                {its.length > 0 && <div className="small" style={{ marginTop: 8 }}>{its.map((c) => c.name).join(' + ')}</div>}
                {hints.map((h) => <div key={h} className="warn-line"><AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />{h}</div>)}
              </section>
            );
          })}

          <div className="section-title" style={{ marginTop: 12 }}>
            <h2>Tủ đồ mang theo</h2>
            <button className="link-btn small" onClick={() => setEditItem({ id: uid(), name: '', kind: 'top', purpose: 'casual', prepared: false })}><Plus size={15} />Thêm đồ</button>
          </div>
          {trip.clothes.length === 0 && <div className="card"><Empty emoji="👗" title="Chưa có món đồ nào">Thêm quần áo, chụp ảnh để phối đồ theo ngày.</Empty></div>}
          <div className="cloth-grid">
            {trip.clothes.map((c) => (
              <div key={c.id} className="cloth" onClick={() => setEditItem(c)} style={{ cursor: 'pointer' }}>
                <div className="ph" style={c.photo ? { backgroundImage: `url(${c.photo})` } : undefined}>{!c.photo && CLOTHING_KINDS[c.kind].emoji}</div>
                <div className="tick" onClick={(e) => e.stopPropagation()}><CheckBox on={c.prepared} onClick={() => togglePrepared(c.id)} label="Đã chuẩn bị" /></div>
                <div className="info">
                  <div className="ellipsis" style={{ fontWeight: 600 }}>{c.name}</div>
                  <div className="xs muted ellipsis">{CLOTHING_PURPOSES[c.purpose]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <aside className="col">
          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Tóm tắt outfit</div>
            <table style={{ width: '100%', borderCollapse: 'collapse' }} className="small">
              <thead><tr className="muted xs" style={{ textAlign: 'left' }}><th style={{ padding: '4px 0', width: 70 }}>Ngày</th><th>Outfit</th></tr></thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.index} style={{ borderTop: '1px solid var(--line)' }}>
                    <td style={{ padding: '8px 0', fontWeight: 600 }}>Ngày {d.index + 1}</td>
                    <td>{items(outfitOf(d.index).itemIds).map((c) => c.name).join(' + ') || <span className="muted">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="xs muted" style={{ marginTop: 10 }}>{trip.clothes.filter((c) => c.prepared).length}/{trip.clothes.length} món đã chuẩn bị</div>
          </div>

          <div className="card">
            <div className="card-title row" style={{ gap: 8 }}><Shirt size={17} className="green" />Gọn vali hơn</div>
            {a.duplicates.length === 0 && a.unused.length === 0 && a.overCount.length === 0 && (
              <div className="small muted" style={{ marginTop: 6 }}>Tủ đồ gọn gàng, món nào cũng được dùng 👍</div>
            )}
            {a.duplicates.map((g) => (
              <div key={g.items[0].id} className="warn-line">
                <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{g.items.length} món “{CLOTHING_KINDS[g.items[0].kind].label} · {CLOTHING_PURPOSES[g.items[0].purpose]}” trùng công năng, {g.unused.map((c) => c.name).join(', ')} chưa dùng ngày nào – cân nhắc bỏ bớt.</span>
              </div>
            ))}
            {a.overCount.map((g) => (
              <div key={g[0].id} className="warn-line"><AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} /><span>Mang {g.length} đôi giày cùng kiểu – 1–2 đôi là đủ.</span></div>
            ))}
            {a.unused.length > 0 && a.duplicates.length === 0 && (
              <div className="small muted" style={{ marginTop: 8 }}>Chưa dùng: {a.unused.map((c) => c.name).join(', ')}</div>
            )}
          </div>
        </aside>
      </div>

      {pickDay != null && <PickSheet trip={trip} day={pickDay} onClose={() => setPickDay(null)} />}
      {editItem && <ItemSheet trip={trip} item={editItem} onClose={() => setEditItem(null)} />}
    </div>
  );
}

function PickSheet({ trip, day, onClose }: { trip: Trip; day: number; onClose: () => void }) {
  const { updateTrip } = useStore();
  const cur = trip.outfits.find((o) => o.day === day);
  const [ids, setIds] = useState<string[]>(cur?.itemIds ?? []);
  const [activity, setActivity] = useState(cur?.activity ?? '');
  const [note, setNote] = useState(cur?.note ?? '');
  const toggle = (id: string) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const save = () => {
    updateTrip(trip.id, (t) => {
      const o = t.outfits.find((x) => x.day === day);
      if (o) Object.assign(o, { itemIds: ids, activity, note });
      else t.outfits.push({ day, itemIds: ids, activity, note });
    });
    onClose();
  };
  const usedElsewhere = (id: string) => trip.outfits.filter((o) => o.day !== day && o.itemIds.includes(id)).map((o) => o.day + 1);
  const kinds = Object.keys(CLOTHING_KINDS) as ClothingKind[];
  return (
    <Sheet open onClose={onClose} title={`Outfit ngày ${day + 1}`} footer={<button className="btn block" onClick={save}>Lưu outfit</button>}>
      <div className="form">
        <Field label="Hoạt động chính">
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {ACTIVITIES.map((a) => <button key={a} type="button" className={`chip outline ${activity === a ? 'active' : ''}`} onClick={() => setActivity(activity === a ? '' : a)}>{a}</button>)}
          </div>
        </Field>
        {trip.clothes.length === 0 && <div className="small muted">Thêm đồ vào tủ trước nhé.</div>}
        {kinds.map((k) => {
          const list = trip.clothes.filter((c) => c.kind === k);
          if (!list.length) return null;
          return (
            <div key={k}>
              <div className="small" style={{ fontWeight: 600, marginBottom: 8 }}>{CLOTHING_KINDS[k].emoji} {CLOTHING_KINDS[k].label}</div>
              <div className="cloth-grid">
                {list.map((c) => {
                  const other = usedElsewhere(c.id);
                  return (
                    <button key={c.id} type="button" className={`cloth ${ids.includes(c.id) ? 'selected' : ''}`} onClick={() => toggle(c.id)}>
                      <div className="ph" style={c.photo ? { backgroundImage: `url(${c.photo})` } : undefined}>{!c.photo && CLOTHING_KINDS[c.kind].emoji}</div>
                      <div className="info"><div className="ellipsis" style={{ fontWeight: 600 }}>{c.name}</div>
                        <div className="xs muted ellipsis">{other.length ? `Ngày ${other.join(', ')}` : CLOTHING_PURPOSES[c.purpose]}</div></div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        <Field label="Ghi chú"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Phối tông be – trắng để chụp ảnh" /></Field>
      </div>
    </Sheet>
  );
}

function ItemSheet({ trip, item, onClose }: { trip: Trip; item: ClothingItem; onClose: () => void }) {
  const { updateTrip } = useStore();
  const [c, setC] = useState(item);
  const isNew = !trip.clothes.some((x) => x.id === item.id);
  const save = () => {
    if (!c.name.trim()) { toast('Nhập tên món đồ nhé'); return; }
    updateTrip(trip.id, (t) => {
      const i = t.clothes.findIndex((x) => x.id === c.id);
      if (i >= 0) t.clothes[i] = c; else t.clothes.push(c);
    });
    onClose();
  };
  const remove = () => {
    updateTrip(trip.id, (t) => {
      t.clothes = t.clothes.filter((x) => x.id !== c.id);
      t.outfits.forEach((o) => { o.itemIds = o.itemIds.filter((id) => id !== c.id); });
    });
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={isNew ? 'Thêm món đồ' : c.name}
      footer={<div className="row">{!isNew && <button className="btn danger" onClick={remove} aria-label="Xoá"><Trash2 size={18} /></button>}<button className="btn block grow" onClick={save}>Lưu</button></div>}>
      <div className="form">
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <label className="cloth" style={{ width: 110, cursor: 'pointer', flexShrink: 0 }}>
            <div className="ph" style={c.photo ? { backgroundImage: `url(${c.photo})` } : undefined}>{!c.photo && <Camera size={26} className="muted" />}</div>
            <div className="info xs muted" style={{ textAlign: 'center' }}>{c.photo ? 'Đổi ảnh' : 'Tải ảnh'}</div>
            <input type="file" accept="image/*" hidden onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setC({ ...c, photo: await compressImage(f, 600, 0.75) });
            }} />
          </label>
          <div className="form grow">
            <Field label="Tên món đồ"><input className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="VD: Hoodie xám" /></Field>
            <div className="row"><CheckBox on={c.prepared} onClick={() => setC({ ...c, prepared: !c.prepared })} /><span className="small">Đã chuẩn bị</span></div>
          </div>
        </div>
        <Field label="Loại">
          <select className="select" value={c.kind} onChange={(e) => setC({ ...c, kind: e.target.value as ClothingKind })}>
            {(Object.keys(CLOTHING_KINDS) as ClothingKind[]).map((k) => <option key={k} value={k}>{CLOTHING_KINDS[k].emoji} {CLOTHING_KINDS[k].label}</option>)}
          </select>
        </Field>
        <Field label="Công năng">
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {(Object.keys(CLOTHING_PURPOSES) as ClothingPurpose[]).map((p) => (
              <button key={p} type="button" className={`chip outline ${c.purpose === p ? 'active' : ''}`} onClick={() => setC({ ...c, purpose: p })}>{CLOTHING_PURPOSES[p]}</button>
            ))}
          </div>
        </Field>
      </div>
    </Sheet>
  );
}
