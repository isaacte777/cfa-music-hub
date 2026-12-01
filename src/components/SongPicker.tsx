import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useLibrary, type LibrarySong } from '@/lib/library-data';
import { SongLyricsButton } from '@/components/SongLyrics';

/** Floating picker that lets an editor insert a song already in the repertoire. */
export function SongPicker({ onSelect, onClose }: { onSelect: (song: LibrarySong) => void; onClose: () => void }) {
  const { songs } = useLibrary();
  const [query, setQuery] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLInputElement>('input')?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? songs.filter(s => `${s.name} ${s.source} ${s.lead}`.toLowerCase().includes(q)) : songs;
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [songs, query]);

  return (
    <div className="overlay song-picker-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className="song-picker" role="dialog" aria-modal="true" aria-label="Repertorio de canciones">
        <header className="song-picker-head">
          <h2>Repertorio</h2>
          <button className="close-btn" type="button" aria-label="Cerrar" onClick={onClose}><X className="icon" /></button>
        </header>
        <div className="song-picker-search">
          <Search className="icon" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar canción, artista o voz…"
            aria-label="Buscar en el repertorio"
          />
        </div>
        <div className="song-picker-list">
          {filtered.length === 0 ? (
            <p className="hint">No se encontraron canciones{query ? ` para “${query}”` : ''}.</p>
          ) : (
            filtered.map(song => (
              <div className="song-picker-item" key={song.id}>
                <button className="song-picker-main" type="button" onClick={() => onSelect(song)}>
                  <span className="sp-name">{song.name}</span>
                  {song.source && <span className="sp-source">{song.source}</span>}
                  {song.lead && <span className="sp-lead">{song.lead}</span>}
                </button>
                <div className="song-picker-actions">
                  {song.lyrics?.trim() && <SongLyricsButton song={song} />}
                  <button className="sp-add" type="button" aria-label={`Agregar ${song.name} a la lista`} title="Agregar a la lista" onClick={() => onSelect(song)}>
                    <Plus className="icon" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
