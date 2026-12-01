import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session, User } from '@supabase/supabase-js';
import { AdminDialog } from '@/components/AdminDialog';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signOut: vi.fn(),
    },
  },
}));

vi.mock('@/components/AdminAuthProvider', () => ({
  useAdminAuth: () => ({ email: '', isAdmin: false, loading: false, error: '', refresh: vi.fn() }),
}));

describe('Administrator sign-in', () => {
  beforeEach(() => vi.clearAllMocks());

  it('signs in with the supplied email and password', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
      data: { user: { id: 'admin-user' } as User, session: { access_token: 'test-token' } as Session },
      error: null,
    });
    render(<AdminDialog onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Correo electrónico'), { target: { value: 'admin@cfa-musicas.local' } });
    fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
    await waitFor(() => expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'admin@cfa-musicas.local', password: 'test-password' }));
  });
});
