import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRouter, createMemoryHistory, RouterContextProvider } from '@tanstack/react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mergeServiceSongs, recordService, recordSavedServices, toSong, type LibrarySong } from '@/lib/library-data';
import type { Service, Song } from '@/lib/cfa-data';
import { Route } from '@/routes/repertorio';
import { routeTree } from '@/routeTree.gen';

vi.mock('@/components/AdminAuthProvider', () => ({
  useAdminAuth: () => ({ isAdmin: true, loading: false, email: 'test@example.com', error: '', refresh: vi.fn() }),
}));
vi.mock('@/lib/services.functions', () => ({ listServices: vi.fn(async () => []), saveService: vi.fn(), deleteService: vi.fn() }));

const lyrics = 'Tono: Db\nBbm       Db\nFue por amor';
const complete: Song = { name: 'Prueba de repertorio', source: 'Cfa Music', lead: 'Heidy', note: 'Db (Re bemol)', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', lyrics };
const service = (song: Song): Service => ({ roles: [], voces: [], sections: [{ title: 'ADORACIONES', songs: [song] }] });
const entry: LibrarySong = { ...complete, id: 'existing', link: complete.link ?? '', lyrics, updatedAt: 100 };

describe('Repertoire coordination with saved lists', () => {
  beforeEach(() => localStorage.clear());

  it('imports video, key and exact chord spacing from a saved list', () => {
    const merged = mergeServiceSongs([], [complete], 200);
    expect(merged[0]).toMatchObject({ name: 'Prueba de repertorio', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', note: 'Db (Re bemol)', lyrics });
    if (!merged[0]) throw new Error('Song missing');
    expect(toSong(merged[0])).toEqual(complete);
  });

  it('does not erase lyrics, video or key when another list has empty metadata', () => {
    const merged = mergeServiceSongs([entry], [{ ...complete, lyrics: '', link: '', note: '' }], 200);
    expect(merged[0]?.lyrics).toBe(lyrics);
    expect(merged[0]?.link).toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(merged[0]?.note).toBe('Db (Re bemol)');
  });

  it('updates the same song and artist without duplicate entries', () => {
    const merged = mergeServiceSongs([entry], [{ ...complete, name: '  PRUEBA DE REPERTORIO  ', source: 'cfa music', lyrics: 'Tono: Eb\nCm Eb\nNueva letra' }], 200);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.id).toBe('existing');
    expect(merged[0]?.lyrics).toBe('Tono: Eb\nCm Eb\nNueva letra');
  });

  it('keeps the latest lyrics when an older saved list is loaded later', () => {
    const merged = mergeServiceSongs([entry], [{ ...complete, lyrics: 'Letra antigua' }], 50);
    expect(merged[0]?.lyrics).toBe(lyrics);
    expect(merged).toBe(mergeServiceSongs(merged, [complete], 100));
  });

  it('recovers existing saved-list metadata and persists it in the local repertoire', () => {
    const saved = { ...complete, name: 'Canción recuperada' };
    recordSavedServices([{ content: service(saved), updatedAt: '2026-12-01T20:00:00Z' }]);
    const stored = JSON.parse(localStorage.getItem('cfa-musicas-library-v1') ?? '{}') as { songs: LibrarySong[] };
    expect(stored.songs.find(song => song.name === 'Canción recuperada')).toMatchObject({ lyrics, note: 'Db (Re bemol)', link: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
  });

  it('shows a list-added song in the repertoire editor with video, key and chords', async () => {
    recordService(service({ ...complete, name: 'Canción desde lista' }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(['services', new Date().getFullYear()], []);
    const router = createRouter({ routeTree, context: { queryClient: client }, history: createMemoryHistory({ initialEntries: ['/repertorio'] }) });
    const Component = Route.options.component;
    if (!Component) throw new Error('Repertoire component missing');
    render(<QueryClientProvider client={client}><RouterContextProvider router={router}><Component /></RouterContextProvider></QueryClientProvider>);
    fireEvent.change(await screen.findByLabelText('Buscar canción'), { target: { value: 'Canción desde lista' } });
    expect(await screen.findByRole('heading', { name: 'Canción desde lista' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Editar Canción desde lista' }));
    expect(screen.getByLabelText('Tonalidad / Nota')).toHaveValue('Db (Re bemol)');
    expect(screen.getByLabelText('Link (YouTube, Spotify…)')).toHaveValue('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(screen.getByLabelText('Letra y acordes')).toHaveValue(lyrics);
  });
});