import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Guitar,
  Maximize2,
  Minimize2,
  Minus,
  MoonStar,
  Music2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Type,
  X,
} from 'lucide-react';
import { songLink, youtubeId, type Song } from '@/lib/cfa-data';
import { Button } from '@/components/ui/button';
import {
  chordSegments,
  originalKey,
  parseLyrics,
  transposeChord,
  transposeKeyLine,
  transposeLyrics,
} from '@/lib/song-transposition';
import '@/song-transposition.css';

const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 24;
const SCROLL_SPEEDS = [0.5, 1, 1.5, 2];

/** "Letra" button for a song row; opens the musician's chord-sheet reader. */
export function SongLyricsButton({ song }: { song: Song }) {
  const [open, setOpen] = useState(false);
  if (!song.name) return null;
  return <>
    <Button variant="source" size="source" type="button" className="song-go song-lyrics" aria-label={`Ver letra de ${song.name}`} title="Ver letra y acordes" onClick={event => { event.stopPropagation(); setOpen(true); }}><ScrollText className="icon" /></Button>
    {open && createPortal(<LyricsWindow song={song} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

function LyricsWindow({ song, onClose }: { song: Song; onClose: () => void }) {
  const [semitones, setSemitones] = useState(0);
  const [mini, setMini] = useState(false);
  const [fontSize, setFontSize] = useState(16);
  const [showChords, setShowChords] = useState(true);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1);
  const [stageMode, setStageMode] = useState(false);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [scrollProgress, setScrollProgress] = useState(0);
  const modalRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const video = youtubeId(song);
  const link = songLink(song);
  const lyrics = (song.lyrics ?? '').replace(/^\n+|\n+$/g, '');
  const lines = parseLyrics(lyrics);
  const hasChords = lines.some(line => line.chords.length > 0);
  const key = originalKey(lyrics);
  const preferFlats = key?.includes('b') ?? lyrics.includes('b');

  const getScroller = useCallback(() => (
    window.matchMedia('(max-width: 820px)').matches ? bodyRef.current : textRef.current
  ), []);

  const updateScrollProgress = useCallback(() => {
    const scroller = getScroller();
    if (!scroller) return;
    const available = scroller.scrollHeight - scroller.clientHeight;
    setScrollProgress(available <= 0 ? 0 : Math.min(1, Math.max(0, scroller.scrollTop / available)));
  }, [getScroller]);

  const toggleAutoScroll = useCallback(() => {
    if (!autoScroll) {
      const scroller = getScroller();
      if (scroller && scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 2) {
        scroller.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    setAutoScroll(value => !value);
  }, [autoScroll, getScroller]);

  const copyChordSheet = useCallback(async () => {
    if (!lyrics) return;
    const text = transposeLyrics(lyrics, semitones, preferFlats);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('Copy unavailable');
      }
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyStatus('idle'), 2200);
  }, [lyrics, preferFlats, semitones]);

  const shortcutsRef = useRef({
    toggleAutoScroll,
    transposeDown: () => setSemitones(value => value - 1),
    transposeUp: () => setSemitones(value => value + 1),
    resetKey: () => setSemitones(0),
    toggleChords: () => setShowChords(value => !value),
    toggleStage: () => setStageMode(value => !value),
  });
  shortcutsRef.current = {
    toggleAutoScroll,
    transposeDown: () => setSemitones(value => value - 1),
    transposeUp: () => setSemitones(value => value + 1),
    resetKey: () => setSemitones(0),
    toggleChords: () => setShowChords(value => !value),
    toggleStage: () => setStageMode(value => !value),
  };

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    modalRef.current?.querySelector<HTMLElement>('button')?.focus();
    // Capture phase: this window sits above the song sheet, so its keys must not reach the sheet's own dialog.
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeRef.current(); return; }
      if (event.key === 'Tab') {
        event.stopPropagation();
        const elements = Array.from(modalRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],iframe,select,[tabindex="0"]') ?? [])
          .filter(element => element.getClientRects().length > 0);
        const first = elements[0], last = elements.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target?.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (event.key === ' ' && target?.closest('button,a')) return;
      const actions = shortcutsRef.current;
      if (event.key === ' ') actions.toggleAutoScroll();
      else if (event.key === '+' || event.key === '=') actions.transposeUp();
      else if (event.key === '-') actions.transposeDown();
      else if (event.key === '0') actions.resetKey();
      else if (event.key.toLowerCase() === 'c') actions.toggleChords();
      else if (event.key.toLowerCase() === 'e') actions.toggleStage();
      else return;
      event.preventDefault();
      event.stopPropagation();
    }
    document.addEventListener('keydown', keydown, true);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', keydown, true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    if (!autoScroll) return;
    let animationFrame = 0;
    let previousTime = performance.now();
    const scroll = (time: number) => {
      const scroller = getScroller();
      if (!scroller) return;
      const elapsed = Math.min(64, Math.max(0, time - previousTime));
      previousTime = time;
      const remaining = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
      if (remaining <= 1) {
        setAutoScroll(false);
        setScrollProgress(1);
        return;
      }
      scroller.scrollTop += (elapsed / 1000) * 22 * scrollSpeed;
      animationFrame = requestAnimationFrame(scroll);
    };
    animationFrame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(animationFrame);
  }, [autoScroll, getScroller, scrollSpeed]);

  useEffect(() => {
    updateScrollProgress();
    window.addEventListener('resize', updateScrollProgress);
    return () => window.removeEventListener('resize', updateScrollProgress);
  }, [fontSize, showChords, stageMode, updateScrollProgress]);

  const readerStyle = { '--lyrics-font-size': `${fontSize}px` } as CSSProperties;
  const pauseForManualScroll = () => setAutoScroll(false);

  return <div className="overlay lyrics-overlay" onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) onClose(); }}>
    <div ref={modalRef} className={`lyrics-modal ${link ? '' : 'no-video'} ${stageMode ? 'stage-mode' : ''}`} role="dialog" aria-modal="true" aria-labelledby="lyrics-title" style={readerStyle}>
      <header className="lyrics-head">
        <div className="lyrics-heading">
          <span className="lyrics-eyebrow"><Music2 className="icon" />Cifra y letra</span>
          <h2 id="lyrics-title">{song.name}</h2>
          {song.source && <p className="lyrics-artist">{song.source}</p>}
        </div>
        <Button variant="source" size="source" type="button" className="lyrics-close" aria-label="Cerrar letra" onClick={onClose}><X className="icon" /></Button>
      </header>

      <div className="musician-toolbar">
        <div className="musician-tools">
          {hasChords && <div className="tool-group tone-group" role="group" aria-label="Cambiar tonalidad">
            <span className="tool-label">Tono</span>
            <Button variant="source" size="source" className="tool-icon transpose-step" aria-label="Bajar medio tono" title="Bajar medio tono (−)" aria-keyshortcuts="-" onClick={() => setSemitones(value => value - 1)}><Minus /></Button>
            <output className="transpose-key" aria-live="polite" aria-label={`Tonalidad ${key ? transposeChord(key, semitones, preferFlats) : 'no definida'}`}>
              <strong>{key ? transposeChord(key, semitones, preferFlats) : '—'}</strong>
              <small>{semitones === 0 ? 'Original' : `${semitones > 0 ? '+' : ''}${semitones}`}</small>
            </output>
            <Button variant="source" size="source" className="tool-icon transpose-step" aria-label="Subir medio tono" title="Subir medio tono (+)" aria-keyshortcuts="+" onClick={() => setSemitones(value => value + 1)}><Plus /></Button>
            <Button variant="source" size="source" className="tool-icon transpose-reset" disabled={semitones === 0} aria-label="Restaurar tono original" title="Tono original (0)" onClick={() => setSemitones(0)}><RotateCcw /><span className="reset-label">Original</span></Button>
          </div>}

          <div className="tool-group font-group" role="group" aria-label="Tamaño del texto">
            <Type className="tool-symbol" aria-hidden="true" />
            <Button variant="source" size="source" className="tool-icon" disabled={fontSize <= MIN_FONT_SIZE} aria-label="Reducir tamaño del texto" onClick={() => setFontSize(value => Math.max(MIN_FONT_SIZE, value - 1))}><Minus /></Button>
            <output className="font-size-value" aria-live="polite" aria-label="Tamaño del texto">{Math.round((fontSize / 16) * 100)}%</output>
            <Button variant="source" size="source" className="tool-icon" disabled={fontSize >= MAX_FONT_SIZE} aria-label="Aumentar tamaño del texto" onClick={() => setFontSize(value => Math.min(MAX_FONT_SIZE, value + 1))}><Plus /></Button>
          </div>

          {hasChords && <Button variant="source" size="source" className={`tool-button chords-toggle ${showChords ? 'is-active' : ''}`} aria-pressed={showChords} aria-keyshortcuts="c" title="Mostrar u ocultar acordes (C)" onClick={() => setShowChords(value => !value)}>
            <Guitar /><span>Acordes</span><span className="toggle-state">{showChords ? 'Sí' : 'No'}</span>
          </Button>}

          <div className="tool-group autoscroll-group" role="group" aria-label="Desplazamiento automático">
            <Button variant="source" size="source" className={`tool-button autoscroll-toggle ${autoScroll ? 'is-active' : ''}`} aria-pressed={autoScroll} aria-keyshortcuts="Space" disabled={!lyrics} title="Iniciar o pausar con la barra espaciadora" onClick={toggleAutoScroll}>
              {autoScroll ? <Pause /> : <Play />}<span>{autoScroll ? 'Pausar desplazamiento' : 'Desplazamiento automático'}</span>
            </Button>
            <label className="speed-control">
              <span className="sr-only">Velocidad de desplazamiento</span>
              <select value={scrollSpeed} aria-label="Velocidad de desplazamiento" onChange={event => setScrollSpeed(Number(event.target.value))}>
                {SCROLL_SPEEDS.map(speed => <option key={speed} value={speed}>{String(speed).replace('.', ',')}×</option>)}
              </select>
            </label>
          </div>

          <Button variant="source" size="source" className={`tool-button copy-tool ${copyStatus === 'copied' ? 'is-active' : ''}`} disabled={!lyrics} title="Copiar la cifra en la tonalidad seleccionada" onClick={copyChordSheet}>
            {copyStatus === 'copied' ? <Check /> : <Copy />}<span>{copyStatus === 'copied' ? 'Cifra copiada' : copyStatus === 'error' ? 'No se pudo copiar' : 'Copiar cifra'}</span>
          </Button>

          <Button variant="source" size="source" className={`tool-button stage-tool ${stageMode ? 'is-active' : ''}`} aria-pressed={stageMode} aria-keyshortcuts="e" title="Modo escenario: alto contraste y cifra a todo el ancho (E)" onClick={() => setStageMode(value => !value)}>
            <MoonStar /><span>Modo escenario</span>
          </Button>
        </div>
        <div className="lyrics-scroll-progress" role="progressbar" aria-label="Progreso de lectura" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(scrollProgress * 100)}>
          <span style={{ transform: `scaleX(${scrollProgress})` }} />
        </div>
      </div>

      <div ref={bodyRef} className="lyrics-body" onScroll={updateScrollProgress} onWheel={pauseForManualScroll} onTouchStart={pauseForManualScroll}>
        {link && <div className="lyrics-media">
          {video
            ? <div className={`lyrics-player ${mini ? 'is-mini' : ''}`}><div className="lyrics-video"><iframe src={`https://www.youtube-nocookie.com/embed/${video}?rel=0`} title={`Video de ${song.name}`} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div>
              <div className="mini-info" aria-hidden={!mini}><span className="mini-eq"><i /><i /><i /><i /></span><span className="mini-text"><strong>{song.name}</strong>{song.source && <small>{song.source}</small>}</span></div>
              <Button variant="source" size="source" type="button" className="mini-toggle" aria-label={mini ? 'Mostrar video' : 'Achicar video'} title={mini ? 'Mostrar video' : 'Achicar video'} onClick={() => setMini(value => !value)}>{mini ? <Maximize2 className="icon" /> : <Minimize2 className="icon" />}</Button></div>
            : <p className="lyrics-novideo">El enlace de esta canción no es de YouTube, así que no se puede reproducir aquí.</p>}
          <div className="lyrics-meta">
            {song.lead && <span className="lyrics-chip"><strong>Voces</strong>{song.lead}</span>}
            {song.note && <span className="lyrics-chip"><strong>Nota</strong>{song.note}</span>}
            <a className="lyrics-open" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink className="icon" />{video ? 'Abrir en YouTube' : 'Abrir enlace'}</a>
          </div>
        </div>}
        <div ref={textRef} className="lyrics-text-wrap" tabIndex={0} aria-label="Cifra. Usá la barra espaciadora para iniciar o pausar el desplazamiento." onScroll={updateScrollProgress} onWheel={pauseForManualScroll} onTouchStart={pauseForManualScroll}>
          {lyrics
            ? hasChords ? <div className={`chord-sheet ${showChords ? '' : 'without-chords'}`}>{lines.map((line, index) => {
              if (!line.chords.length) return <div className="chord-prose" key={index}>{transposeKeyLine(line.text, semitones, preferFlats) || '\u00a0'}</div>;
              if (!showChords) return line.verse === null ? null : <div className="chord-prose lyrics-only-line" key={index}>{line.verse || '\u00a0'}</div>;
              return <div className="chord-line" key={index}>
                {line.chords[0] && line.chords[0].column > 0 && <span className="chord-segment"><span className="chord-symbol">{' '.repeat(line.chords[0].column)}</span><span>{(line.verse ?? '').slice(0, line.chords[0].column)}</span></span>}
                {chordSegments(line).map((segment, segmentIndex) => <span className="chord-segment" key={segmentIndex} style={{ minWidth: `${segment.width}ch` }}><span className="chord-symbol">{transposeChord(segment.text, semitones, preferFlats)}</span><span>{segment.verse || '\u00a0'}</span></span>)}
              </div>;
            })}</div> : <p className="lyrics-text">{lyrics}</p>
            : <div className="lyrics-empty"><span className="lyrics-empty-icon"><ScrollText className="icon" /></span><strong>Aún no se agregó la letra de esta canción</strong><span>Cuando un administrador la cargue, va a aparecer aquí.</span></div>}
        </div>
      </div>
      <footer className="lyrics-shortcuts" aria-label="Atajos de teclado"><span><kbd>Espacio</kbd> desplazar</span><span><kbd>+</kbd><kbd>−</kbd> tono</span><span><kbd>C</kbd> acordes</span><span><kbd>E</kbd> escenario</span></footer>
    </div>
  </div>;
}
