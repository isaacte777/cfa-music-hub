import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { adminStatus } from '@/lib/admin.functions';

type AuthState = { email: string; isAdmin: boolean; loading: boolean; error: string; refresh: () => Promise<void> };
const AuthContext = createContext<AuthState>({ email: '', isAdmin: false, loading: true, error: '', refresh: async () => {} });

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState({ email: '', isAdmin: false, loading: true, error: '' });
  const status = useServerFn(adminStatus);
  const queryClient = useQueryClient();
  async function refresh() {
    let email = '';
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setState({ email: '', isAdmin: false, loading: false, error: '' }); return; }
      email = user.email ?? '';
      const result = await status();
      setState({ ...result, email, loading: false, error: '' });
    } catch {
      setState({ email, isAdmin: false, loading: false, error: 'No se pudo verificar tu acceso. Intenta nuevamente.' });
    }
  }
  useEffect(() => {
    void refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED'].includes(event)) return;
      if (event !== 'SIGNED_OUT') void queryClient.invalidateQueries();
      setTimeout(() => void refresh(), 0);
    });
    return () => subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={{ ...state, refresh }}>{children}</AuthContext.Provider>;
}
export const useAdminAuth = () => useContext(AuthContext);