import { useEffect, useState, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import type { Member } from '../types';

export function Sheet({ open, onClose, title, children, footer }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn sm" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        </div>
        {children}
        {footer && <div style={{ marginTop: 18 }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Progress({ value, over }: { value: number; over?: boolean }) {
  return (
    <div className={`progress ${over ? 'over' : ''}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Ring({ value, size = 74, color = 'var(--green)' }: { value: number; size?: number; color?: string }) {
  const r = size / 2 - 7;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e6ebe2" strokeWidth="8" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, value) / 100)} style={{ transition: 'stroke-dashoffset .5s' }} />
      </svg>
      <span>{Math.round(value)}%</span>
    </div>
  );
}

export function Avatar({ m, size = 32 }: { m: Member; size?: number }) {
  return (
    <span className="avatar" title={m.name} style={{ background: m.color, width: size, height: size, fontSize: size * 0.38 }}>
      {m.name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}

export function CheckBox({ on, onClick, label }: { on: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" className={`check ${on ? 'on' : ''}`} onClick={onClick} aria-pressed={on} aria-label={label ?? 'Đánh dấu'}>
      {on && <Check size={14} strokeWidth={3} />}
    </button>
  );
}

export function Empty({ emoji, title, children }: { emoji: string; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="emoji">{emoji}</div>
      <div style={{ fontWeight: 600, color: 'var(--text)' }}>{title}</div>
      {children && <div className="small" style={{ marginTop: 6 }}>{children}</div>}
    </div>
  );
}

export function Stars({ value = 0, onChange }: { value?: number; onChange: (v: number) => void }) {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" className={i <= value ? 'on' : ''} onClick={() => onChange(i === value ? 0 : i)} aria-label={`${i} sao`}>★</button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div className="field"><label>{label}</label>{children}</div>;
}

/** Ô nhập tiền: hiển thị 1.200.000, lưu số. */
export function MoneyInput({ value, onChange, placeholder }: { value?: number; onChange: (n: number) => void; placeholder?: string }) {
  const [text, setText] = useState(value ? new Intl.NumberFormat('vi-VN').format(value) : '');
  useEffect(() => { setText(value ? new Intl.NumberFormat('vi-VN').format(value) : ''); }, [value]);
  return (
    <input className="input" inputMode="numeric" placeholder={placeholder ?? '0'} value={text}
      onChange={(e) => {
        const n = parseInt(e.target.value.replace(/\D/g, '') || '0', 10);
        setText(n ? new Intl.NumberFormat('vi-VN').format(n) : '');
        onChange(n);
      }} />
  );
}

let toastTimer: ReturnType<typeof setTimeout> | undefined;
let pushToast: ((s: string) => void) | null = null;
export const toast = (s: string) => pushToast?.(s);
export function ToastHost() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    pushToast = (s) => { setMsg(s); clearTimeout(toastTimer); toastTimer = setTimeout(() => setMsg(null), 2600); };
    return () => { pushToast = null; };
  }, []);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}
