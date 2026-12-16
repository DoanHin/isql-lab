import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { get, post } from './api';

export interface User { id: string; username: string; role: 'student' | 'admin'; full_name: string | null; class_name: string | null; seq_no: number | null }
interface Ctx { user: User | null; loading: boolean; refresh: () => Promise<void>; logout: () => Promise<void> }
const AuthCtx = createContext<Ctx>({ user: null, loading: true, refresh: async () => {}, logout: async () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try { const r = await get<{ user: User | null }>('/auth/me'); setUser(r.user); } catch { setUser(null); } finally { setLoading(false); }
  }, []);
  const logout = useCallback(async () => { await post('/auth/logout').catch(() => {}); setUser(null); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const h = () => setUser(null);
    window.addEventListener('isql:unauthorized', h);
    return () => window.removeEventListener('isql:unauthorized', h);
  }, []);
  return <AuthCtx.Provider value={{ user, loading, refresh, logout }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
