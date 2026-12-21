import { useState } from 'react';
import { ArrowRight, Pencil, Plus, Trash2, UserPlus, Wand2 } from 'lucide-react';
import { useStore } from '../store';
import { TopBar, useTrip } from '../components/Layout';
import { NotFound } from './Dashboard';
import { Avatar, CheckBox, Empty, Field, MoneyInput, Progress, Sheet, toast } from '../components/ui';
import { EXPENSE_CATEGORIES, MEMBER_COLORS } from '../lib/constants';
import { fmtDate, fmtMoney, settle, toISODate, totals, tripDays, uid } from '../lib/utils';
import type { Expense, ExpenseCategory, Trip } from '../types';

type Tab = 'overview' | 'list' | 'split';
const CATS = Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[];

export default function Expenses() {
  const trip = useTrip();
  const [tab, setTab] = useState<Tab>('overview');
  const [editing, setEditing] = useState<Expense | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  if (!trip) return <NotFound />;

  const tt = totals(trip);
  const remain = tt.budget - tt.actual;
  const newExpense = (): Expense => ({
    id: uid(), category: 'food', title: '', amount: 0, date: toISODate(new Date()),
    paidBy: trip.members[0]?.id ?? '', splitAmong: trip.members.map((m) => m.id),
  });

  return (
    <div className="page">
      <TopBar title="Chi phí" sub={trip.name} back={`/trip/${trip.id}`}
        actions={<button className="icon-btn" onClick={() => setEditing(newExpense())} aria-label="Thêm khoản chi"><Plus size={20} /></button>} />

      <section className="card" style={{ background: 'linear-gradient(150deg,#5d8b63,#2f5a37)', color: '#fff' }}>
        <div className="row between">
          <div>
            <div className="small" style={{ opacity: .85 }}>Đã chi thực tế</div>
            <div className="serif" style={{ fontSize: 34, fontWeight: 500 }}>{fmtMoney(tt.actual)}</div>
          </div>
          <button className="btn sm" style={{ background: 'rgba(255,255,255,.16)', boxShadow: 'none' }} onClick={() => setBudgetOpen(true)}><Pencil size={14} />Ngân sách</button>
        </div>
        <div style={{ margin: '12px 0 8px' }}><Progress value={tt.budget ? (tt.actual / tt.budget) * 100 : 0} over={remain < 0} /></div>
        <div className="row between small" style={{ opacity: .92 }}>
          <span>Dự kiến {fmtMoney(tt.budget)}</span>
          <span>{remain >= 0 ? `Còn ${fmtMoney(remain)}` : `Vượt ${fmtMoney(-remain)}`}</span>
        </div>
        <div className="xs" style={{ opacity: .75, marginTop: 6 }}>Mỗi người ~{fmtMoney(tt.actual / Math.max(1, trip.members.length))} · Lịch trình ước tính {fmtMoney(tt.planned)}</div>
      </section>

      <div className="seg" style={{ margin: '18px 0 14px' }}>
        {([['overview', 'Theo nhóm'], ['list', 'Khoản chi'], ['split', 'Chia tiền']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} className={`chip ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-desk-2">
          {CATS.map((c) => {
            const v = tt.byCat[c];
            const pct = v.budget ? (v.actual / v.budget) * 100 : v.actual ? 100 : 0;
            return (
              <div key={c} className="card bar-row">
                <span className="cat-ic" style={{ background: EXPENSE_CATEGORIES[c].color + '1f' }}>{EXPENSE_CATEGORIES[c].emoji}</span>
                <div>
                  <div className="row between">
                    <div><div className="card-title">{EXPENSE_CATEGORIES[c].label}</div><div className="xs muted">{EXPENSE_CATEGORIES[c].hint}</div></div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontWeight: 600, color: v.budget && v.actual > v.budget ? 'var(--red)' : undefined }}>{fmtMoney(v.actual)}</div>
                      <div className="xs muted">/ {fmtMoney(v.budget)}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 8 }}><Progress value={pct} over={!!v.budget && v.actual > v.budget} /></div>
                  {v.planned > 0 && <div className="xs muted" style={{ marginTop: 6 }}>Từ lịch trình: {fmtMoney(v.planned)}</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'list' && <ExpenseList trip={trip} onEdit={setEditing} />}
      {tab === 'split' && <Split trip={trip} />}

      {editing && <ExpenseSheet trip={trip} expense={editing} onClose={() => setEditing(null)} />}
      {budgetOpen && <BudgetSheet trip={trip} onClose={() => setBudgetOpen(false)} />}
    </div>
  );
}

function ExpenseList({ trip, onEdit }: { trip: Trip; onEdit: (e: Expense) => void }) {
  if (!trip.expenses.length) return <div className="card"><Empty emoji="🧾" title="Chưa có khoản chi">Bấm + để ghi lại khoản chi đầu tiên.</Empty></div>;
  const byDate: Record<string, Expense[]> = {};
  [...trip.expenses].sort((a, b) => b.date.localeCompare(a.date)).forEach((e) => { (byDate[e.date] ||= []).push(e); });
  const member = (id: string) => trip.members.find((m) => m.id === id);
  return (
    <div className="col" style={{ gap: 14 }}>
      {Object.entries(byDate).map(([d, list]) => (
        <section key={d} className="card">
          <div className="row between small"><b>{fmtDate(d, true)}</b><span className="muted">{fmtMoney(list.reduce((s, e) => s + e.amount, 0))}</span></div>
          {list.map((e) => {
            const payer = member(e.paidBy);
            return (
              <button key={e.id} className="exp-item" style={{ width: '100%', background: 'none', border: 0, borderBottom: '1px solid var(--line)', textAlign: 'left' }} onClick={() => onEdit(e)}>
                <span className="cat-ic" style={{ background: EXPENSE_CATEGORIES[e.category].color + '1f' }}>{EXPENSE_CATEGORIES[e.category].emoji}</span>
                <span className="grow">
                  <span style={{ fontWeight: 600, display: 'block' }} className="ellipsis">{e.title || EXPENSE_CATEGORIES[e.category].label}</span>
                  <span className="xs muted">{payer?.name ?? '?'} trả · chia {e.splitAmong.length} người</span>
                </span>
                <b>{fmtMoney(e.amount)}</b>
              </button>
            );
          })}
        </section>
      ))}
    </div>
  );
}

function Split({ trip }: { trip: Trip }) {
  const { updateTrip } = useStore();
  const [name, setName] = useState('');
  const { balances, transfers } = settle(trip);
  const m = (id: string) => trip.members.find((x) => x.id === id)!;
  const paid = (id: string) => trip.expenses.filter((e) => e.paidBy === id).reduce((s, e) => s + e.amount, 0);
  const addMember = () => {
    if (!name.trim()) return;
    updateTrip(trip.id, (t) => { t.members.push({ id: uid(), name: name.trim(), color: MEMBER_COLORS[t.members.length % MEMBER_COLORS.length] }); });
    setName('');
  };
  const removeMember = (id: string) => {
    if (trip.expenses.some((e) => e.paidBy === id || e.splitAmong.includes(id))) { toast('Thành viên đã có khoản chi, không xoá được'); return; }
    updateTrip(trip.id, (t) => { t.members = t.members.filter((x) => x.id !== id); });
  };
  return (
    <div className="grid grid-desk-2">
      <section className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>Thành viên ({trip.members.length})</div>
        {trip.members.map((x) => {
          const b = balances[x.id] ?? 0;
          return (
            <div key={x.id} className="exp-item">
              <Avatar m={x} />
              <span className="grow"><b>{x.name}</b><span className="xs muted" style={{ display: 'block' }}>Đã trả {fmtMoney(paid(x.id))}</span></span>
              <span className={`badge ${b > 0.5 ? '' : b < -0.5 ? 'red' : 'gray'}`}>{b > 0.5 ? `+${fmtMoney(b)}` : b < -0.5 ? `−${fmtMoney(-b)}` : 'Hoà'}</span>
              {trip.members.length > 1 && <button className="icon-btn sm ghost" onClick={() => removeMember(x.id)} aria-label={`Xoá ${x.name}`}><Trash2 size={15} className="muted" /></button>}
            </div>
          );
        })}
        <form className="row" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); addMember(); }}>
          <input className="input grow" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tên thành viên" />
          <button className="btn sm" style={{ height: 46 }} aria-label="Thêm thành viên"><UserPlus size={17} /></button>
        </form>
      </section>
      <section className="card">
        <div className="card-title" style={{ marginBottom: 10 }}>Cần chuyển để cân bằng</div>
        {transfers.length === 0 && <div className="small muted">Mọi người đã hoà, không ai nợ ai 🎉</div>}
        <div className="col" style={{ gap: 8 }}>
          {transfers.map((t, i) => (
            <div key={i} className="transfer">
              <Avatar m={m(t.from)} size={28} /><span className="small"><b>{m(t.from).name}</b></span>
              <ArrowRight size={16} className="muted" />
              <Avatar m={m(t.to)} size={28} /><span className="small grow"><b>{m(t.to).name}</b></span>
              <b>{fmtMoney(t.amount)}</b>
            </div>
          ))}
        </div>
        <div className="xs muted" style={{ marginTop: 10 }}>Số tiền chuyển đã được gộp tối thiểu, mỗi người chỉ cần chuyển ít lần nhất.</div>
      </section>
    </div>
  );
}

function ExpenseSheet({ trip, expense, onClose }: { trip: Trip; expense: Expense; onClose: () => void }) {
  const { updateTrip } = useStore();
  const [e, setE] = useState(expense);
  const isNew = !trip.expenses.some((x) => x.id === expense.id);
  const save = () => {
    if (!e.amount) { toast('Nhập số tiền nhé'); return; }
    if (!e.splitAmong.length) { toast('Chọn ít nhất 1 người chia'); return; }
    updateTrip(trip.id, (t) => {
      const i = t.expenses.findIndex((x) => x.id === e.id);
      if (i >= 0) t.expenses[i] = e; else t.expenses.push(e);
    });
    onClose();
  };
  const toggleSplit = (id: string) => setE({ ...e, splitAmong: e.splitAmong.includes(id) ? e.splitAmong.filter((x) => x !== id) : [...e.splitAmong, id] });
  const days = tripDays(trip);
  return (
    <Sheet open onClose={onClose} title={isNew ? 'Thêm khoản chi' : 'Sửa khoản chi'}
      footer={<div className="row">
        {!isNew && <button className="btn danger" aria-label="Xoá" onClick={() => { updateTrip(trip.id, (t) => { t.expenses = t.expenses.filter((x) => x.id !== e.id); }); onClose(); }}><Trash2 size={18} /></button>}
        <button className="btn block grow" onClick={save}>Lưu</button>
      </div>}>
      <div className="form">
        <Field label="Số tiền"><MoneyInput value={e.amount} onChange={(n) => setE({ ...e, amount: n })} /></Field>
        <Field label="Nội dung"><input className="input" value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} placeholder="VD: Ăn tối lẩu gà lá é" /></Field>
        <Field label="Nhóm chi phí">
          <div className="chips" style={{ flexWrap: 'wrap' }}>
            {CATS.map((c) => <button key={c} type="button" className={`chip outline ${e.category === c ? 'active' : ''}`} onClick={() => setE({ ...e, category: c })}>{EXPENSE_CATEGORIES[c].emoji} {EXPENSE_CATEGORIES[c].label}</button>)}
          </div>
        </Field>
        <div className="form-2">
          <Field label="Ngày"><input className="input" type="date" value={e.date} onChange={(x) => setE({ ...e, date: x.target.value })} /></Field>
          <Field label="Người trả">
            <select className="select" value={e.paidBy} onChange={(x) => setE({ ...e, paidBy: x.target.value })}>
              {trip.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          {days.map((d) => <button key={d.index} type="button" className={`chip outline ${e.date === d.iso ? 'active' : ''}`} style={{ height: 30, fontSize: 12.5 }} onClick={() => setE({ ...e, date: d.iso })}>Ngày {d.index + 1}</button>)}
        </div>
        <Field label={`Chia đều cho (${e.splitAmong.length} người · ${fmtMoney(e.amount / Math.max(1, e.splitAmong.length))}/người)`}>
          <div className="col" style={{ gap: 8 }}>
            {trip.members.map((m) => (
              <div key={m.id} className="row"><CheckBox on={e.splitAmong.includes(m.id)} onClick={() => toggleSplit(m.id)} label={m.name} /><Avatar m={m} size={26} /><span className="small">{m.name}</span></div>
            ))}
          </div>
        </Field>
        <Field label="Ghi chú"><input className="input" value={e.note ?? ''} onChange={(x) => setE({ ...e, note: x.target.value })} /></Field>
      </div>
    </Sheet>
  );
}

function BudgetSheet({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const { updateTrip } = useStore();
  const [b, setB] = useState({ ...trip.budgets });
  const tt = totals(trip);
  const total = Object.values(b).reduce((s, n) => s + n, 0);
  return (
    <Sheet open onClose={onClose} title="Ngân sách dự kiến"
      footer={<button className="btn block" onClick={() => { updateTrip(trip.id, (t) => { t.budgets = b; }); onClose(); }}>Lưu · tổng {fmtMoney(total)}</button>}>
      <div className="form">
        <button type="button" className="btn soft sm" style={{ justifySelf: 'start' }} onClick={() => {
          const next = { ...b };
          CATS.forEach((c) => { if (tt.byCat[c].planned) next[c] = Math.max(next[c], Math.ceil(tt.byCat[c].planned / 10000) * 10000); });
          setB(next);
        }}><Wand2 size={14} />Lấy theo ước tính lịch trình</button>
        {CATS.map((c) => (
          <Field key={c} label={`${EXPENSE_CATEGORIES[c].emoji} ${EXPENSE_CATEGORIES[c].label} – ${EXPENSE_CATEGORIES[c].hint}`}>
            <MoneyInput value={b[c]} onChange={(n) => setB({ ...b, [c]: n })} />
          </Field>
        ))}
      </div>
    </Sheet>
  );
}
