// Registro (repertorio) de canciones y convocados del ministerio de CFA Artes Caacupé.
// Se guarda solo en el navegador (localStorage) para no depender del esquema de la
// base de datos. Cada administrador construye su propio repertorio mientras carga listas;
// el mismo dato alimenta el selector rápido dentro del editor de planillas.
import { useEffect, useSyncExternalStore } from 'react';
import { exampleServices, type Service, type Song } from '@/lib/cfa-data';

export type LibrarySong = {
  id: string;
  name: string;
  source: string;
  lead: string;
  note: string;
  link: string;
  lyrics: string;
  updatedAt: number;
};

export type LibraryEntry = { id: string; name: string; updatedAt: number };

export type LibraryState = {
  songs: LibrarySong[];
  people: LibraryEntry[];
  roles: LibraryEntry[];
};

const STORAGE_KEY = 'cfa-musicas-library-v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function norm(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function songKey(song: Pick<Song, 'name' | 'source'>): string {
  return `${norm(song.name) || '—'}::${norm(song.source)}`;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function sortByName<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function seedState(): LibraryState {
  const songs: LibrarySong[] = [];
  const people = new Map<string, LibraryEntry>();
  const roles = new Map<string, LibraryEntry>();
  for (const service of Object.values(exampleServices)) {
    for (const section of service.sections) {
      for (const song of section.songs) {
        if (!str(song.name).trim()) continue;
        const key = songKey(song);
        const previous = songs.find(s => songKey(s) === key);
        if (previous) {
          for (const field of ['link', 'note', 'lyrics'] as const) {
            if (str(song[field]).trim()) previous[field] = str(song[field]);
          }
          continue;
        }
        songs.push({
          id: `seed:${key}`,
          name: str(song.name),
          source: str(song.source),
          lead: str(song.lead),
          note: str(song.note),
          link: str(song.link),
          lyrics: str(song.lyrics),
          updatedAt: 0,
        });
      }
    }
    for (const role of service.roles) {
      const roleName = str(role.name).trim();
      if (roleName && !roles.has(norm(roleName))) roles.set(norm(roleName), { id: `seed:${norm(roleName)}`, name: roleName, updatedAt: 0 });
      const person = str(role.person).trim();
      if (person && !/^confirmar$/i.test(person) && !people.has(norm(person))) people.set(norm(person), { id: `seed:${norm(person)}`, name: person, updatedAt: 0 });
    }
    for (const voice of service.voces) {
      const person = str(voice).trim();
      if (person && !people.has(norm(person))) people.set(norm(person), { id: `seed:${norm(person)}`, name: person, updatedAt: 0 });
    }
  }
  return { songs: sortByName(songs), people: sortByName([...people.values()]), roles: sortByName([...roles.values()]) };
}

function sanitizeSong(raw: unknown): LibrarySong | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<LibrarySong>;
  const name = str(s.name);
  if (!name.trim()) return null;
  return {
    id: str(s.id) || uid('s'),
    name,
    source: str(s.source),
    lead: str(s.lead),
    note: str(s.note),
    link: str(s.link),
    lyrics: str(s.lyrics),
    updatedAt: typeof s.updatedAt === 'number' ? s.updatedAt : 0,
  };
}

function sanitizeEntry(raw: unknown, prefix: string): LibraryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Partial<LibraryEntry>;
  const name = str(e.name);
  if (!name.trim()) return null;
  return { id: str(e.id) || uid(prefix), name, updatedAt: typeof e.updatedAt === 'number' ? e.updatedAt : 0 };
}

// ── Store ──────────────────────────────────────────────────────────────────────
let state: LibraryState = seedState();
const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const listener of listeners) listener();
}

function persist() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / serialization errors
  }
}

/** Reads the persisted repertoire on the client. Safe to call multiple times. */
export function initLibrary() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LibraryState>;
      if (parsed && Array.isArray(parsed.songs)) {
        state = {
          songs: sortByName(parsed.songs.map(sanitizeSong).filter((s): s is LibrarySong => s !== null)),
          people: sortByName((Array.isArray(parsed.people) ? parsed.people : []).map(e => sanitizeEntry(e, 'p')).filter((e): e is LibraryEntry => e !== null)),
          roles: sortByName((Array.isArray(parsed.roles) ? parsed.roles : []).map(e => sanitizeEntry(e, 'r')).filter((e): e is LibraryEntry => e !== null)),
        };
      }
    }
  } catch {
    // corrupt storage: keep the in-memory seed
  }
  emit();
}

const serverSnapshot = state;

function commit(next: LibraryState) {
  state = next;
  persist();
  emit();
}

// ── Mutations ──────────────────────────────────────────────────────────────────
export function addSong(input: Omit<LibrarySong, 'id' | 'updatedAt'>): LibrarySong {
  initLibrary();
  const songs = mergeServiceSongs(state.songs, [input], Date.now());
  const song = songs.find(entry => songKey(entry) === songKey(input));
  if (!song) throw new Error('Ingresa el nombre de la canción.');
  if (songs !== state.songs) commit({ ...state, songs });
  return song;
}

export function updateSong(id: string, patch: Partial<Omit<LibrarySong, 'id' | 'updatedAt'>>): void {
  const songs = state.songs.map(s => (s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s));
  commit({ ...state, songs: sortByName(songs) });
}

export function removeSong(id: string): void {
  commit({ ...state, songs: state.songs.filter(s => s.id !== id) });
}

/** Adds a song loaded inside a service to the repertoire, updating the existing
 *  entry when the song is already there. This way, lyrics (and other fields)
 *  entered directly in a service list are saved to the repertoire too. */
export function mergeServiceSongs(library: LibrarySong[], incoming: Song[], updatedAt: number): LibrarySong[] {
  let next = library;
  for (const song of incoming) {
    if (!str(song.name).trim()) continue;
    const data = toLibraryInput(song);
    data.name = data.name.trim();
    data.source = data.source.trim();
    const existing = next.find(entry => songKey(entry) === songKey(data));
    if (!existing) {
      next = [...next, { ...data, id: `song:${songKey(data)}`, updatedAt }];
      continue;
    }
    const merged = { ...existing };
    for (const field of ['name', 'source', 'lead', 'note', 'link', 'lyrics'] as const) {
      // A list without lyrics/video/key must never erase the complete repertoire entry.
      if (data[field].trim() && (!existing[field].trim() || updatedAt >= existing.updatedAt)) {
        merged[field] = data[field];
      }
    }
    if (Object.keys(data).some(field => merged[field as keyof typeof data] !== existing[field as keyof typeof data])) {
      merged.updatedAt = Math.max(existing.updatedAt, updatedAt);
      next = next.map(entry => entry.id === existing.id ? merged : entry);
    }
  }
  return next === library ? library : sortByName(next);
}

export function upsertSongFromService(song: Song): void {
  initLibrary();
  const songs = mergeServiceSongs(state.songs, [song], Date.now());
  if (songs !== state.songs) commit({ ...state, songs });
}

/** Rebuild missing repertoire details from already-saved lists; never writes to the database. */
export function recordSavedServices(rows: ReadonlyArray<{ content: Service; updatedAt: string }>): void {
  initLibrary();
  let songs = state.songs;
  for (const row of [...rows].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))) {
    const version = Date.parse(row.updatedAt);
    songs = mergeServiceSongs(songs, row.content.sections.flatMap(section => section.songs), Number.isFinite(version) ? version : 0);
  }
  if (songs !== state.songs) commit({ ...state, songs });
}

function upsertEntry(list: LibraryEntry[], name: string, prefix: string): LibraryEntry[] {
  const clean = name.trim();
  if (!clean) return list;
  if (list.some(e => norm(e.name) === norm(clean))) return list;
  return sortByName([...list, { id: uid(prefix), name: clean, updatedAt: Date.now() }]);
}

function removeEntry(list: LibraryEntry[], id: string): LibraryEntry[] {
  return list.filter(e => e.id !== id);
}

export function addPerson(name: string): void {
  commit({ ...state, people: upsertEntry(state.people, name, 'p') });
}
export function removePerson(id: string): void {
  commit({ ...state, people: removeEntry(state.people, id) });
}
export function addRole(name: string): void {
  commit({ ...state, roles: upsertEntry(state.roles, name, 'r') });
}
export function removeRole(id: string): void {
  commit({ ...state, roles: removeEntry(state.roles, id) });
}

/** Records every song, musician and role from a saved service into the repertoire. */
export function recordService(service: Service): void {
  initLibrary();
  const songs = mergeServiceSongs(state.songs, service.sections.flatMap(section => section.songs), Date.now());
  let next = songs === state.songs ? state : { ...state, songs };
  for (const role of service.roles) {
    next = { ...next, roles: upsertEntry(next.roles, role.name, 'r'), people: upsertEntry(next.people, role.person, 'p') };
  }
  for (const voice of service.voces) next = { ...next, people: upsertEntry(next.people, voice, 'p') };
  if (next !== state) commit(next);
}

// ── Conversions ────────────────────────────────────────────────────────────────
export function toSong(song: LibrarySong): Song {
  return { name: song.name, source: song.source, lead: song.lead, note: song.note, link: song.link, lyrics: song.lyrics };
}
export function toLibraryInput(song: Song): Omit<LibrarySong, 'id' | 'updatedAt'> {
  return { name: str(song.name), source: str(song.source), lead: str(song.lead), note: str(song.note), link: str(song.link), lyrics: str(song.lyrics) };
}

// ── Hook ───────────────────────────────────────────────────────────────────────
function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}
function getSnapshot(): LibraryState {
  return state;
}

/** Reactive access to the repertoire. Returns the seeded state on the server and
 *  the persisted state after the client has mounted. */
export function useLibrary(): LibraryState {
  useEffect(() => initLibrary(), []);
  return useSyncExternalStore(subscribe, getSnapshot, () => serverSnapshot);
}

export function useLibrarySongs(): LibrarySong[] {
  return useLibrary().songs;
}
export function useLibraryPeople(): string[] {
  return useLibrary().people.map(e => e.name);
}
export function useLibraryRoles(): string[] {
  return useLibrary().roles.map(e => e.name);
}
