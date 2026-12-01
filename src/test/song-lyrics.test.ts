import { describe, expect, it } from 'vitest';
import { youtubeId, type Song } from '@/lib/cfa-data';
import { serviceSchema } from '@/lib/service-validation';

const song = (link: string): Song => ({ name: 'Júbilo', source: 'MSM', lead: '', note: '', link });

describe('youtubeId', () => {
  it('reads the video id from the usual YouTube link shapes', () => {
    expect(youtubeId(song('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s'))).toBe('dQw4w9WgXcQ');
    expect(youtubeId(song('https://youtu.be/dQw4w9WgXcQ?si=abc'))).toBe('dQw4w9WgXcQ');
    expect(youtubeId(song('music.youtube.com/watch?v=dQw4w9WgXcQ'))).toBe('dQw4w9WgXcQ');
    expect(youtubeId(song('https://www.youtube.com/shorts/dQw4w9WgXcQ'))).toBe('dQw4w9WgXcQ');
  });
  it('returns null for missing or non-YouTube links', () => {
    expect(youtubeId(song(''))).toBeNull();
    expect(youtubeId(song('https://open.spotify.com/track/123'))).toBeNull();
    expect(youtubeId(song('https://www.youtube.com/@canal'))).toBeNull();
  });
});

describe('song lyrics in saved lists', () => {
  const list = (extra: object) => ({ roles: [], voces: [], sections: [{ title: 'INICIO', songs: [{ name: 'Júbilo', source: '', lead: '', note: '', ...extra }] }] });
  it('keeps the lyrics and treats older songs as having none', () => {
    expect(serviceSchema.parse(list({ lyrics: 'Línea 1\nLínea 2' })).sections[0]?.songs[0]?.lyrics).toBe('Línea 1\nLínea 2');
    expect(serviceSchema.parse(list({})).sections[0]?.songs[0]?.lyrics).toBe('');
  });
});
