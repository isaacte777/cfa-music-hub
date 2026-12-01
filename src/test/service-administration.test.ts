import { describe, expect, it } from 'vitest';
import { requireAdminRole, saveServiceSchema, serviceSchema, serviceDateSchema } from '@/lib/service-validation';
describe('Administrator list rules', () => {
  it('rejects changes without administrator permission', () => {
    expect(() => requireAdminRole(false)).toThrow('Solo un administrador');
    expect(() => requireAdminRole(true)).not.toThrow();
  });
  it('allows adding, changing, removing and reordering every list field', () => {
    const list = { roles: [{ name: 'Sonido', person: 'Ana' }], voces: ['María'], sections: [{ title: 'FINAL', songs: [{ name: 'Nueva canción', source: 'CFA', lead: 'María', note: 'En Sol', link: 'https://youtube.com/watch?v=123', lyrics: 'Primera línea' }] }] };
    expect(serviceSchema.parse(list)).toEqual(list);
    expect(serviceSchema.parse({ roles: [], voces: [], sections: [] })).toEqual({ roles: [], voces: [], sections: [] });
  });
  it('allows creating a list and moving an existing list with its saved version', () => {
    const content = { roles: [], voces: [], sections: [] };
    expect(saveServiceSchema.parse({ date: '2026-12-06', content, originalDate: null, expectedUpdatedAt: null }).date).toBe('2026-12-06');
    expect(saveServiceSchema.parse({ date: '2026-12-07', content, originalDate: '2026-12-06', expectedUpdatedAt: '2026-11-30T20:00:00Z' }).originalDate).toBe('2026-12-06');
  });
  it('rejects invalid calendar dates and unsafe song links', () => {
    expect(serviceDateSchema.safeParse('2026-02-30').success).toBe(false);
    expect(serviceSchema.safeParse({ roles: [], voces: [], sections: [{ title: '', songs: [{ name: '', source: '', lead: '', note: '', link: 'javascript:alert(1)' }] }] }).success).toBe(false);
  });
});