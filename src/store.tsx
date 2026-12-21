import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { get, set } from 'idb-keyval';
import type { AppState, Settings, Trip } from './types';
import { demoTrip } from './lib/seed';
import { envApiKey } from './lib/google';

const KEY = 'tripfun:v1';

const defaultState = (): AppState => ({
  trips: [demoTrip()],
  settings: { googleApiKey: '', travelMode: 'TWO_WHEELER' },
});

// Lưu trữ cục bộ bằng IndexedDB (đủ chỗ cho ảnh), dự phòng bộ nhớ tạm nếu trình duyệt chặn.
async function load(): Promise<AppState | null> {
  try { return ((await get(KEY)) as AppState | undefined) ?? null; } catch { return null; }
}
async function save(s: AppState) {
  try { await set(KEY, s); } catch { /* bỏ qua: môi trường không cho lưu */ }
}

interface Store {
  ready: boolean;
  state: AppState;
  apiKey: string;
  getTrip: (id?: string) => Trip | undefined;
  addTrip: (t: Trip) => void;
  removeTrip: (id: string) => void;
  /** Cập nhật kiểu "mutate bản sao": update(id, t => { t.name = 'x' }) */
  updateTrip: (id: string, recipe: (t: Trip) => void) => void;
  updateSettings: (p: Partial<Settings>) => void;
  replaceAll: (s: AppState) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    load().then((s) => {
      if (s?.trips) setState({ ...defaultState(), ...s, settings: { ...defaultState().settings, ...s.settings } });
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => save(state), 250);
    return () => clearTimeout(t);
  }, [state, ready]);

  const updateTrip = useCallback((id: string, recipe: (t: Trip) => void) => {
    setState((s) => ({
      ...s,
      trips: s.trips.map((t) => {
        if (t.id !== id) return t;
        const copy = structuredClone(t);
        recipe(copy);
        return copy;
      }),
    }));
  }, []);

  const value = useMemo<Store>(() => ({
    ready,
    state,
    apiKey: state.settings.googleApiKey || envApiKey,
    getTrip: (id) => state.trips.find((t) => t.id === id),
    addTrip: (t) => setState((s) => ({ ...s, trips: [t, ...s.trips] })),
    removeTrip: (id) => setState((s) => ({ ...s, trips: s.trips.filter((t) => t.id !== id) })),
    updateTrip,
    updateSettings: (p) => setState((s) => ({ ...s, settings: { ...s.settings, ...p } })),
    replaceAll: (s) => setState(s),
  }), [ready, state, updateTrip]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore phải nằm trong StoreProvider');
  return s;
}
