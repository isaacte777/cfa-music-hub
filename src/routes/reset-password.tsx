import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import logo from '@/assets/cfa-logo.png.asset.json';
export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [
    { title: 'Nueva contraseña · CFA Músicas' }, { name: 'description', content: 'Recupera el acceso a tu cuenta de CFA Músicas.' },
    { property: 'og:title', content: 'Nueva contraseña · CFA Músicas' }, { property: 'og:description', content: 'Recupera el acceso a tu cuenta de CFA Músicas.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: ResetPassword,
});
function ResetPassword() {
  const [ready, setReady] = useState(false), [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  const [error, setError] = useState(''), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (hash.get('type') !== 'recovery') { setError('Este enlace no es válido. Solicita un nuevo enlace de recuperación.'); return; }
    void supabase.auth.getUser().then(({ data }) => { setReady(Boolean(data.user)); if (!data.user) setError('El enlace venció. Solicita uno nuevo.'); });
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setError('');
    if (password !== confirm) { setError('Las contraseñas no coinciden.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setError('No se pudo cambiar la contraseña. Solicita otro enlace e intenta nuevamente.'); return; }
    setSaved(true); window.history.replaceState(null, '', '/reset-password');
  }
  return <main className="auth-page"><div className="login-card"><img src={logo.url} alt="CFA Artes" className="auth-page-logo" /><h1>{saved ? 'Contraseña actualizada' : 'Nueva contraseña'}</h1>{error && <p className="form-error" role="alert">{error}</p>}{ready && !saved && <form className="auth-form" onSubmit={submit}><label htmlFor="new-password">Nueva contraseña</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /><label htmlFor="confirm-password">Confirmar contraseña</label><input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)} /><Button variant="source" size="source" className="primary-btn wide" disabled={busy}>{busy ? 'Guardando…' : 'Guardar contraseña'}</Button></form>}<Link to="/" className="account-link">Volver al calendario</Link></div></main>;
}