import { describe, expect, it } from 'vitest';
import { dateKey, weekendDays, exampleServices, serviceSongs } from '@/lib/cfa-data';
describe('Imported calendar behavior', () => {
  it('preserves all nine November 2026 weekend dates', () => {
    expect(weekendDays(2026,10).map(dateKey)).toEqual(['2026-11-01','2026-11-07','2026-11-08','2026-11-14','2026-11-15','2026-11-21','2026-11-22','2026-11-28','2026-11-29']);
  });
  it('preserves all eight bundled services and November 22 song assignments', () => {
    expect(Object.keys(exampleServices)).toEqual(['2026-11-08', '2026-11-14', '2026-11-22', '2026-11-28', '2026-12-06', '2026-12-13', '2026-12-20', '2026-12-27']);
    expect(serviceSongs(exampleServices['2026-11-22'])).toHaveLength(7);
    expect(serviceSongs(exampleServices['2026-11-22'])[0]).toEqual({name:'Júbilo',source:'MSM',lead:'Rubén',note:''});
  });
  it('keeps missing services empty instead of creating a record during viewing', () => {
    expect(serviceSongs(exampleServices['2026-11-01'])).toEqual([]);
    expect(exampleServices['2026-11-01']).toBeUndefined();
  });
});
