import { useState, type MouseEvent, type ReactNode } from 'react';
import { AdminDialog } from './AdminDialog';
import { useDialog } from '@/lib/use-dialog';

/** Opens the administrator sign-in as a floating window when the header "Administrar" link is pressed. */
export function AdminModalHost({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  function capture(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target instanceof Element) || !event.target.closest('a.admin-btn')) return;
    event.preventDefault();
    setOpen(true);
  }
  return <div className="admin-modal-host" onClickCapture={capture}>
    {children}
    {open && <AdminModal onClose={() => setOpen(false)} />}
  </div>;
}

function AdminModal({ onClose }: { onClose: () => void }) {
  const ref = useDialog(onClose);
  return <div className="overlay admin-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={ref} className="admin-modal" role="dialog" aria-modal="true" aria-label="Acceso de administrador"><AdminDialog onClose={onClose} /></div>
  </div>;
}
