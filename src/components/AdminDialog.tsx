import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { LockKeyhole, LogOut, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAdminAuth } from './AdminAuthProvider';
import { adminLoginSchema } from '@/lib/admin-login-validation';

export function AdminDialog({ onClose }: { onClose?: () => void } = {}) {
  const auth = useAdminAuth();
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = adminLoginSchema.safeParse({ email, password });
    if (!parsed.success) { setError('Ingresa un correo válido y tu contraseña.'); return; }
    setBusy(true); setError('');
    try {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) { setError('No se pudo iniciar sesión. Revisa tu correo y contraseña.'); return; }
      setPassword('');
      await auth.refresh();
    } catch {
      setError('No se pudo conectar con el servicio de acceso. Intenta nuevamente.');
    } finally { setBusy(false); }
  }
  return <div className="login-card admin-account">
    {onClose && <Button variant="source" size="source" type="button" className="close-btn" aria-label="Cerrar" onClick={onClose}><X className="icon" /></Button>}
    <div className="login-logo"><LockKeyhole className="icon" /></div>
    <h1>Acceso de administrador</h1>
    {(error || auth.error) && <p className="form-error" role="alert">{error || auth.error}</p>}
    {auth.loading ? <p className="account-note">Verificando acceso…</p> : auth.email ? <>
      <p className="account-email">{auth.email}</p>
      {!auth.isAdmin && <p className="form-error">Esta cuenta no tiene acceso de administrador.</p>}
      {onClose ? <Button variant="source" size="source" className="primary-btn wide" onClick={onClose}>Volver al calendario</Button> : <Button variant="source" size="source" asChild className="primary-btn wide"><Link to="/">Volver al calendario</Link></Button>}
      <Button variant="source" size="source" className="account-link" onClick={async () => { await supabase.auth.signOut(); await auth.refresh(); }}><LogOut className="icon" />Cerrar sesión</Button>
    </> : <form className="auth-form" onSubmit={submit}>
      <label htmlFor="admin-email">Correo electrónico</label>
      <input id="admin-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} required />
      <label htmlFor="admin-password">Contraseña</label>
      <input id="admin-password" type="password" autoComplete="current-password" maxLength={1024} value={password} onChange={e => setPassword(e.target.value)} required />
      <Button variant="source" size="source" className="primary-btn wide" disabled={busy}>{busy ? 'Iniciando sesión…' : 'Iniciar sesión'}</Button>
    </form>}
  </div>;
}