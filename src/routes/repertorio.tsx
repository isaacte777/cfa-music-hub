import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { servicesOptions } from '@/lib/services-query';
import { Button } from '@/components/ui/button';
import { songLink, type Service } from '@/lib/cfa-data';
import { ArrowLeft, Library, LockKeyhole, Music2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  addPerson,
  addRole,
  addSong,
  recordSavedServices,
  removePerson,
  removeRole,
  removeSong,
  updateSong,
  useLibrary,
  type LibraryEntry,
  type LibrarySong,
} from '@/lib/library-data';
import { SongLyricsButton } from '@/components/SongLyrics';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import logo from '@/assets/cfa-logo.png.asset.json';

export const Route = createFileRoute('/repertorio')({
  head: () => ({
    meta: [
      { title: 'CFA Músicas · Repertorio' },
      { name: 'description', content: 'Canciones con letras y acordes, y convocados del ministerio de CFA Artes Caacupé.' },
      { property: 'og:title', content: 'CFA Músicas · Repertorio' },
      { property: 'og:description', content: 'Canciones, letras, acordes y equipos de CFA Artes Caacupé.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesOptions(new Date().getFullYear())),
  component: Repertorio,
});

type Tab = 'songs' | 'people';
type Editing = { mode: 'new' } | { mode: 'edit'; song: LibrarySong } | null;

function Repertorio() {
  const { songs, people, roles } = useLibrary();
  const auth = useAdminAuth();
  const queryClient = useQueryClient();
  const { data: savedLists } = useSuspenseQuery(servicesOptions(new Date().getFullYear()));
  useEffect(() => {
    if (!auth.isAdmin) return;
    const cachedLists = queryClient.getQueriesData<Array<{ content: Service; updatedAt: string }>>({ queryKey: ['services'] });
    recordSavedServices(cachedLists.flatMap(([, rows]) => rows ?? []));
  }, [savedLists, auth.isAdmin, queryClient]);
  const [tab, setTab] = useState<Tab>('songs');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Editing>(null);
  const [mounted, setMounted] = useState(false);

  // Avoid SSR/client hydration mismatch: personalize only after mount.
  useEffect(() => setMounted(true), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? songs.filter(s => `${s.name} ${s.source} ${s.lead}`.toLowerCase().includes(q)) : songs;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [songs, query]);

  return (
    <div className="repertorio-page">
      <header className="repertorio-header">
        <div className="repertorio-inner">
          <div className="brand">
            <div className="brand-logo"><img src={logo.url} alt="CFA Artes" className="logo-img" /></div>
            <div className="brand-text"><h1>CFA Músicas</h1><p>Repertorio del ministerio</p></div>
          </div>
          <Link to="/" className="ghost-btn" aria-label="Volver al calendario"><ArrowLeft className="icon" />Calendario</Link>
        </div>
      </header>

      <main className="repertorio-main">
        {!auth.isAdmin ? (
          <div className="repertorio-locked">
            <div className="locked-card">
              <LockKeyhole className="locked-icon" />
              <h2>Acceso de administrador</h2>
              <p>El repertorio de canciones y convocados está disponible para administradores. Iniciá sesión para ver, editar y reutilizar el material del ministerio.</p>
              <Link to="/" className="primary-btn">Volver al calendario</Link>
              <p className="locked-hint">Usá “Administrar” en la cabecera para iniciar sesión.</p>
            </div>
          </div>
        ) : !mounted ? (
          <p className="hint">Cargando repertorio…</p>
        ) : (
          <>
            <div className="repertorio-tabs" role="tablist" aria-label="Secciones del repertorio">
              <Button variant="source" size="source" className={`rep-tab ${tab === 'songs' ? 'active' : ''}`} role="tab" aria-selected={tab === 'songs'} onClick={() => setTab('songs')}>
                <Music2 className="icon" />Canciones <span className="rep-count">{songs.length}</span>
              </Button>
              <Button variant="source" size="source" className={`rep-tab ${tab === 'people' ? 'active' : ''}`} role="tab" aria-selected={tab === 'people'} onClick={() => setTab('people')}>
                <Library className="icon" />Convocados <span className="rep-count">{people.length + roles.length}</span>
              </Button>
            </div>

            {tab === 'songs' ? (
              <SongsTab
                songs={filtered}
                isAdmin={auth.isAdmin}
                editing={editing}
                query={query}
                onQuery={setQuery}
                onAdd={() => setEditing({ mode: 'new' })}
                onEditSong={song => setEditing({ mode: 'edit', song })}
                onCancelEdit={() => setEditing(null)}
                onSave={input => {
                  if (editing?.mode === 'edit' && editing.song) updateSong(editing.song.id, input);
                  else addSong(input);
                  setEditing(null);
                  setQuery('');
                }}
                onDelete={removeSong}
              />
            ) : (
              <ConvocadosTab people={people} roles={roles} isAdmin={auth.isAdmin} />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function SongsTab({
  songs,
  isAdmin,
  editing,
  query,
  onQuery,
  onAdd,
  onEditSong,
  onCancelEdit,
  onSave,
  onDelete,
}: {
  songs: LibrarySong[];
  isAdmin: boolean;
  editing: Editing;
  query: string;
  onQuery: (value: string) => void;
  onAdd: () => void;
  onEditSong: (song: LibrarySong) => void;
  onCancelEdit: () => void;
  onSave: (input: Omit<LibrarySong, 'id' | 'updatedAt'>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <div className="repertorio-toolbar">
        <div className="repertorio-search">
          <Search className="icon" />
          <input value={query} onChange={e => onQuery(e.target.value)} placeholder="Buscar canción, artista o voz…" aria-label="Buscar canción" />
          {query && <Button variant="source" size="source" className="clear-btn" aria-label="Limpiar búsqueda" onClick={() => onQuery('')}><X className="icon" /></Button>}
        </div>
        {isAdmin && <Button variant="source" size="source" className="primary-btn" onClick={onAdd}><Plus className="icon" />Agregar canción</Button>}
      </div>
      {!isAdmin && <p className="repertorio-note">Inicia sesión como administrador para agregar o editar canciones.</p>}

      {editing && (
        <SongForm key={editing.mode === 'edit' ? editing.song.id : 'new'} song={editing.mode === 'edit' ? editing.song : null} onCancel={onCancelEdit} onSave={onSave} />
      )}

      {songs.length === 0 ? (
        <p className="hint">{query ? `No hay canciones para “${query}”.` : 'Aún no hay canciones en el repertorio.'}</p>
      ) : (
        <div className={`song-grid ${songs.length >= 12 ? 'is-scroll' : ''}`}>
          {songs.map(song => (
            <article className="song-card" key={song.id}>
              <div className="song-card-head">
                <div className="song-card-titles">
                  <h3>{song.name}</h3>
                  {song.source && <p>{song.source}</p>}
                </div>
                <div className="song-card-actions">
                  {(song.lyrics.trim() || songLink(song)) && <SongLyricsButton song={song} />}
                  {isAdmin && (
                    <>
                      <Button variant="source" size="source" className="icon-btn" aria-label={`Editar ${song.name}`} title="Editar" onClick={() => onEditSong(song)}><Pencil className="icon" /></Button>
                      <Button variant="source" size="source" className="icon-btn danger" aria-label={`Eliminar ${song.name}`} title="Eliminar" onClick={() => { if (window.confirm(`¿Eliminar “${song.name}” del repertorio?`)) onDelete(song.id); }}><Trash2 className="icon" /></Button>
                    </>
                  )}
                </div>
              </div>
              <div className="song-card-meta">
                {song.lead && <span><strong>Voces:</strong> {song.lead}</span>}
                {song.note && <span><strong>Tonalidad:</strong> {song.note}</span>}
                {songLink(song) && <a className="song-card-link" href={songLink(song) ?? undefined} target="_blank" rel="noopener noreferrer">{song.link}</a>}
              </div>
              {song.lyrics?.trim() && (
                <pre className="song-card-lyrics">{song.lyrics.split('\n').slice(0, 4).join('\n')}{song.lyrics.split('\n').length > 4 ? '\n…' : ''}</pre>
              )}
            </article>
          ))}
        </div>
      )}
    </>
  );
}

function SongForm({ song, onCancel, onSave }: { song: LibrarySong | null; onCancel: () => void; onSave: (input: Omit<LibrarySong, 'id' | 'updatedAt'>) => void }) {
  const [name, setName] = useState(song?.name ?? '');
  const [source, setSource] = useState(song?.source ?? '');
  const [lead, setLead] = useState(song?.lead ?? '');
  const [note, setNote] = useState(song?.note ?? '');
  const [link, setLink] = useState(song?.link ?? '');
  const [lyrics, setLyrics] = useState(song?.lyrics ?? '');

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), source: source.trim(), lead: lead.trim(), note: note.trim(), link: link.trim(), lyrics });
  }

  return (
    <form className="song-form" onSubmit={submit}>
      <h3>{song ? 'Editar canción' : 'Nueva canción'}</h3>
      <div className="song-form-grid">
        <label>Nombre<textarea value={name} rows={1} required onChange={e => setName(e.target.value)} placeholder="Nombre de la canción" /></label>
        <label>Artista / Fuente<input value={source} onChange={e => setSource(e.target.value)} placeholder="Ej. Cfa Music" /></label>
        <label>Voces<input value={lead} onChange={e => setLead(e.target.value)} placeholder="Quién la dirige" /></label>
        <label>Tonalidad / Nota<input value={note} onChange={e => setNote(e.target.value)} placeholder="Ej. Do Mayor" /></label>
        <label className="song-form-wide">Link (YouTube, Spotify…)<input type="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://…" /></label>
        <label className="song-form-wide">Letra y acordes<textarea value={lyrics} rows={8} maxLength={20000} onChange={e => setLyrics(e.target.value)} placeholder="Pega aquí la letra con sus acordes" /></label>
      </div>
      <div className="song-form-actions">
        <Button variant="source" size="source" type="button" className="today-btn" onClick={onCancel}>Cancelar</Button>
        <Button variant="source" size="source" type="submit" className="primary-btn">{song ? 'Guardar cambios' : 'Agregar al repertorio'}</Button>
      </div>
    </form>
  );
}

function ConvocadosTab({ people, roles, isAdmin }: { people: LibraryEntry[]; roles: LibraryEntry[]; isAdmin: boolean }) {
  const [person, setPerson] = useState('');
  const [role, setRole] = useState('');

  function addP() { if (person.trim()) { addPerson(person); setPerson(''); } }
  function addR() { if (role.trim()) { addRole(role); setRole(''); } }

  return (
    <div className="convocados-wrap">
      {!isAdmin && <p className="repertorio-note">Inicia sesión como administrador para agregar o quitar nombres.</p>}
      <section className="convocados-col">
        <h3>Personas <span className="rep-count">{people.length}</span></h3>
        <p className="convocados-help">Aparecen al escribir voces y músicos en una lista, y como sugerencias para reutilizarlas.</p>
        {isAdmin && (
          <div className="convocados-add">
            <input value={person} onChange={e => setPerson(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addP(); } }} placeholder="Nombre de persona" aria-label="Nueva persona" />
            <Button variant="source" size="source" className="primary-btn" type="button" onClick={addP}><Plus className="icon" />Agregar</Button>
          </div>
        )}
        {people.length === 0 ? <p className="hint">Sin nombres todavía.</p> : (
          <div className="convocados-chips">
            {people.map(entry => (
              <span className="conv-chip" key={entry.id}>{entry.name}{isAdmin && <Button variant="source" size="source" type="button" aria-label={`Quitar ${entry.name}`} onClick={() => removePerson(entry.id)}><X className="icon" /></Button>}</span>
            ))}
          </div>
        )}
      </section>

      <section className="convocados-col">
        <h3>Roles / Instrumentos <span className="rep-count">{roles.length}</span></h3>
        <p className="convocados-help">Cargos como Teclado, Batería o Voces, listos para reutilizar en cada planilla.</p>
        {isAdmin && (
          <div className="convocados-add">
            <input value={role} onChange={e => setRole(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addR(); } }} placeholder="Nombre del rol" aria-label="Nuevo rol" />
            <Button variant="source" size="source" className="primary-btn" type="button" onClick={addR}><Plus className="icon" />Agregar</Button>
          </div>
        )}
        {roles.length === 0 ? <p className="hint">Sin roles todavía.</p> : (
          <div className="convocados-chips">
            {roles.map(entry => (
              <span className="conv-chip" key={entry.id}>{entry.name}{isAdmin && <Button variant="source" size="source" type="button" aria-label={`Quitar ${entry.name}`} onClick={() => removeRole(entry.id)}><X className="icon" /></Button>}</span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
