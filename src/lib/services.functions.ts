import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { requireAdminRole, saveServiceSchema, serviceDateSchema, serviceSchema } from './service-validation';
import { exampleServices, parseDate } from './cfa-data';

export const listServices = createServerFn({ method: 'GET' })
  .inputValidator((input: unknown) => z.object({ year: z.number().int() }).parse(input))
  .handler(async ({ data }) => {
    const url = process.env['SUPABASE_URL'], key = process.env['SUPABASE_PUBLISHABLE_KEY'];
    if (!url || !key) throw new Error('No se pudo conectar con el calendario.');
    const db = createClient<Database>(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } } });
    const { data: rows, error } = await db.from('services').select('service_date, content, updated_at')
      .gte('service_date', `${data.year}-01-01`).lte('service_date', `${data.year}-12-31`).order('service_date').limit(366);
    if (error) { console.error(error); throw new Error('No se pudo cargar el calendario. Intenta nuevamente.'); }
    const servicesList = (rows ?? []).map(row => ({ date: row.service_date, content: serviceSchema.parse(row.content), updatedAt: row.updated_at, isExample: false }));
    for (const [dateStr, srv] of Object.entries(exampleServices)) {
      if (parseDate(dateStr).getFullYear() === data.year) {
        if (!servicesList.some(s => s.date === dateStr)) {
          servicesList.push({ date: dateStr, content: srv, updatedAt: new Date().toISOString(), isExample: true });
        }
      }
    }
    return servicesList.sort((a, b) => a.date.localeCompare(b.date));
  });

export const saveService = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saveServiceSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    requireAdminRole(!roleError && isAdmin === true);
    const { error } = await context.supabase.rpc('save_service', {
      _date: data.date, _content: data.content,
      ...(data.originalDate ? { _original_date: data.originalDate } : {}),
      ...(data.expectedUpdatedAt ? { _expected_updated_at: data.expectedUpdatedAt } : {}),
    });
    if (error?.code === '23505') throw new Error('Esa fecha ya tiene una lista. Elige otra fecha.');
    if (error) throw new Error(error.message);
    return { date: data.date };
  });

export const deleteService = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ date: serviceDateSchema, updatedAt: z.string() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc('has_role', { _user_id: context.userId, _role: 'admin' });
    requireAdminRole(!roleError && isAdmin === true);
    const { data: rows, error } = await context.supabase.from('services').delete().eq('service_date', data.date).eq('updated_at', data.updatedAt).select('service_date');
    if (error || !rows?.length) throw new Error('La lista cambió. Vuelve a abrirla antes de eliminar.');
    return { deleted: true };
  });
