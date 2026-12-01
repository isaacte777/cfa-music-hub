import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { CalendarDays, List, Grid2X2, Printer, LockKeyhole, ChevronLeft, ChevronRight, Clock, Check, ChevronDown, Music2, X, FileText, ZoomIn, ZoomOut, Maximize, Minus, Plus, Pencil, Save, Trash2, Copy, RotateCcw, Library } from 'lucide-react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useAdminAuth } from '@/components/AdminAuthProvider';
import { useDialog } from '@/lib/use-dialog';
import { servicesOptions } from '@/lib/services-query';
import { saveService, deleteService } from '@/lib/services.functions';
import { Button } from '@/components/ui/button';
import { ScheduleEditor } from '@/components/ScheduleEditor';
import { SongLyricsButton } from '@/components/SongLyrics';
import logo from '@/assets/cfa-logo.png.asset.json';
import { MONTHS, DAYS, defaults, weekendDays, serviceSongs, dateKey, parseDate, longDate, songLink, type Service } from '@/lib/cfa-data';
import { recordService, recordSavedServices } from '@/lib/library-data';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'CFA Músicas · Calendario de Ministerio' },
    { name: 'description', content: 'Listas de canciones, músicos y voces para los servicios de CFA Artes Caacupé.' },
    { property: 'og:title', content: 'CFA Músicas · Calendario de Ministerio' },
    { property: 'og:description', content: 'Consultá las canciones y el equipo de cada sábado y domingo de CFA Artes Caacupé.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesOptions(new Date().getFullYear())),
  component: Index,
});

function SourceButton(props: ComponentProps<typeof Button>) {
  return <Button variant="source" size="source" {...props} />;
}

type Tab = 'calendar' | 'year';
function Index() {
  const [period, setPeriod] = useState({ year: 2026, month: 10 });
  const [tab, setTab] = useState<Tab>('calendar');
  const [dayFilter, setDayFilter] = useState<'sunday' | 'saturday'>('sunday');
  const [selected, setSelected] = useState<string | null>(null);
  const auth = useAdminAuth();
  const { data: rows } = useSuspenseQuery(servicesOptions(period.year));
  useEffect(() => { if (auth.isAdmin) recordSavedServices(rows); }, [rows, auth.isAdmin]);
  const services: Record<string, Service> = Object.fromEntries(rows.map(row => [row.date, row.content]));
  const versions = Object.fromEntries(rows.map(row => [row.date, row.updatedAt]));
  const examples = Object.fromEntries(rows.map(row => [row.date, Boolean(row.isExample)]));
  function monthDates(year: number, month: number) {
    const dates = new Map(weekendDays(year, month).map(day => [dateKey(day), day]));
    for (const row of rows) { const day = parseDate(row.date); if (day.getFullYear() === year && day.getMonth() === month) dates.set(row.date, day); }
    return [...dates.values()].sort((a,b) => a.getTime() - b.getTime());
  }
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => { const now = new Date(); setPeriod({ year: now.getFullYear(), month: now.getMonth() }); }, []);
  const days = monthDates(period.year, period.month);
  const filtered = days.filter(d => (d.getDay() === 0 ? 'sunday' : d.getDay() === 6 ? 'saturday' : '') === dayFilter);
  function move(delta: number) {
    if (tab === 'year') { setPeriod(p => ({ ...p, year: p.year + delta })); return; }
    setPeriod(p => { const next = new Date(p.year, p.month + delta, 1); return { year: next.getFullYear(), month: next.getMonth() }; });
  }
  function today() { const now = new Date(); setPeriod({ year: now.getFullYear(), month: now.getMonth() }); }
  const nav = [{ key: 'calendar' as const, label: 'Calendario', icon: CalendarDays }, { key: 'year' as const, label: 'Año completo', icon: Grid2X2 }];
  return <>
    <header className="app-header"><div className="header-inner">
      <div className="brand"><div className="brand-logo"><img src={logo.url} alt="CFA Artes" className="logo-img" /></div><div className="brand-text"><h1>CFA ARTES</h1><p>Calendario de Ministerio · Artes Caacupé</p></div></div>
      <nav className="main-nav" aria-label="Secciones">
        <div className="main-nav-tabs" role="tablist" aria-label="Vistas del calendario">{nav.map(item => <SourceButton key={item.key} className={`nav-btn ${tab === item.key ? 'active' : ''}`} role="tab" aria-selected={tab === item.key} aria-controls={`tab-${item.key}`} onClick={() => setTab(item.key)}><item.icon className="icon" /><span className="nav-label">{item.label}</span></SourceButton>)}</div>
        {auth.isAdmin && <SourceButton asChild className="nav-btn rep-open"><Link to="/repertorio" aria-label="Abrir repertorio"><Library className="icon" /><span className="nav-label">Repertorio</span></Link></SourceButton>}
      </nav>
      <div className="header-actions"><SourceButton className="ghost-btn" title="Imprimir / Guardar como PDF" onClick={() => window.print()}><Printer className="icon" />Imprimir</SourceButton><SourceButton asChild className={`admin-btn ${auth.isAdmin ? "is-admin" : ""}`}><a href={`${import.meta.env.BASE_URL}admin`}><LockKeyhole className="icon" /><span className="admin-label-full">{auth.isAdmin ? "Administradores" : "Administrar"}</span><span className="admin-label-short">Admin</span></a></SourceButton></div>
    </div></header>
    <div className="sub-bar"><div className="sub-bar-inner"><div className="period-nav">
      <SourceButton className="arrow-btn" aria-label="Anterior" onClick={() => move(-1)}><ChevronLeft className="icon" /></SourceButton>
      <div key={`${period.year}-${period.month}`} className="period-label">{tab !== 'year' && <span className="period-month">{MONTHS[period.month]}</span>}<span className="period-year">{period.year}</span></div>
      <SourceButton className="arrow-btn" aria-label="Siguiente" onClick={() => move(1)}><ChevronRight className="icon" /></SourceButton><SourceButton className="today-btn" onClick={today}><Clock className="icon" />Hoy</SourceButton>
    </div><div className="legend"><span className="legend-item"><i className="dot sunday" />Domingo</span><span className="legend-item"><i className="dot saturday" />Sábado</span><span className="legend-item"><i className="dot filled" />Con lista cargada</span></div></div></div>
    <main className="app-main">
      {auth.isAdmin && <div className="calendar-admin-bar"><div><strong>Calendario de servicios</strong><span>Administrador</span></div><SourceButton className="primary-btn" onClick={() => { const day = days.find(d => !services[dateKey(d)]) ?? new Date(period.year, period.month + 1, 1); setSelected(dateKey(day)); }}><Plus className="icon" />Nueva lista</SourceButton></div>}
      {tab === 'calendar' && <section key={`c-${period.year}-${period.month}`} id="tab-calendar" className="tab-panel active" role="tabpanel"><div className="cal-filter-bar"><div className="day-toggle" role="group" aria-label="Filtrar por día"><SourceButton className={`filter-btn primary ${dayFilter === 'sunday' ? 'active' : ''}`} aria-pressed={dayFilter === 'sunday'} onClick={() => setDayFilter('sunday')}><span className="dot sunday" />Domingos</SourceButton><SourceButton className={`filter-btn ${dayFilter === 'saturday' ? 'active' : ''}`} aria-pressed={dayFilter === 'saturday'} onClick={() => setDayFilter('saturday')}><span className="dot saturday" />Sábados</SourceButton></div></div>
        <div className="calendar-grid">{filtered.map(date => {
          const key = dateKey(date), service = services[key], songs = serviceSongs(service), dow = date.getDay() === 0 ? 'sunday' : 'saturday';
          const leads = [...new Set(songs.map(s => s.lead).filter(Boolean))];
          return <SourceButton key={key} className={`cal-cell day ${dow}`} aria-label={longDate(date)} onClick={() => setSelected(key)}>{service && <span className="cal-filled-mark" title="Con lista" />}<div className="cal-daynum">{date.getDate()}</div><span className={`cal-tag ${dow}`}>{DAYS[date.getDay()]}</span>{service ? <div className="cal-preview"><strong>{songs.length} canciones</strong>{leads.slice(0,3).join(' · ')}</div> : <div className="cal-empty-note">Sin lista todavía</div>}</SourceButton>;
        })}</div>
        <div className="cal-mobile-list" aria-label="Fines de semana del mes">{filtered.map(date => {
          const key = dateKey(date), service = services[key], songs = serviceSongs(service), dow = date.getDay() === 0 ? 'sunday' : 'saturday';
          return <SourceButton key={key} className={`m-day ${service ? 'has-list' : ''}`} aria-label={longDate(date)} onClick={() => setSelected(key)}><span className="m-day-num">{date.getDate()}</span><span className="m-day-info"><span className={`m-day-dow ${dow}`}>{DAYS[date.getDay()]} · {date.getDate()} de {MONTHS[period.month]}</span><span className="m-day-sub">{service ? `${songs.length} canciones · ${songs.slice(0,2).map(s => s.name).join(' · ')}` : 'Sin lista todavía'}</span></span><span className={`m-day-status ${service ? 'ok' : ''}`}>{service ? <Check className="icon" /> : <ChevronRight className="icon" />}</span></SourceButton>;
        })}</div>{!filtered.length && <p className="hint">No hay servicios que coincidan con los filtros seleccionados.</p>}
      </section>}
      {tab === 'year' && <section key={`y-${period.year}`} id="tab-year" className="tab-panel active" role="tabpanel"><div className="year-grid">{MONTHS.map((month,m) => {
        const monthDays = monthDates(period.year,m), filled = monthDays.filter(d => services[dateKey(d)]).length;
        return <article className="month-card" key={month}><div className="month-card-head"><h3>{month}</h3><span>{filled}/{monthDays.length} listas</span></div><div className="month-card-body">{monthDays.map(date => {
          const key = dateKey(date), service = services[key], songs = serviceSongs(service);
          return <SourceButton key={key} className="year-day" aria-label={longDate(date)} onClick={() => setSelected(key)}><span className={`yd-dot ${date.getDay() === 0 ? 'sunday' : 'saturday'}`} /><span className="yd-date">{DAYS[date.getDay()]?.slice(0,3)} {date.getDate()} {month.slice(0,3).toUpperCase()}</span><span className="yd-info">{service ? songs.slice(0,3).map(s => s.name).join(' · ') || 'Lista sin canciones' : '—'}</span><span className={`yd-badge ${service ? '' : 'empty'}`}>{service ? `${songs.length} canciones` : 'vacía'}</span></SourceButton>;
        })}</div></article>;
      })}</div></section>}
    </main>
    <footer className="app-footer"><div className="footer-mark"><Music2 className="icon" /></div><p>CFA ARTES · Ministerio de alabanza y adoración</p></footer>
    {selected && <ServiceViewer key={selected} date={selected} service={services[selected]} version={versions[selected] ?? null} isExample={examples[selected] ?? false} isAdmin={auth.isAdmin} onClose={() => setSelected(null)} onSaved={key => { const d = parseDate(key); setPeriod({ year: d.getFullYear(), month: d.getMonth() }); setSelected(key); }} />}
  </>;
}

function ServiceViewer({ date, service, version, isExample, isAdmin, onClose, onSaved }: { date: string; service: Service | undefined; version: string | null; isExample: boolean; isAdmin: boolean; onClose: () => void; onSaved: (key: string) => void }) {
  const [changed, setChanged] = useState(false);
  const [targetDate, setTargetDate] = useState(date);
  const [copyDate, setCopyDate] = useState('');
  const [copyOpen, setCopyOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const save = useServerFn(saveService), remove = useServerFn(deleteService);
  const queryClient = useQueryClient();
  function close() { if (!changed || window.confirm('Hay cambios sin guardar. ¿Descartarlos y cerrar?')) onClose(); }
  const ref = useDialog(close);
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const parsed = parseDate(targetDate);
  const [display, setDisplay] = useState<Service>(() => structuredClone(service ?? { roles: defaults.defaultRoles, voces: defaults.defaultVoces, sections: defaults.defaultSections }));
  const [editing, setEditing] = useState(isAdmin && !service);
  async function persist(copy = false) {
    setError(''); setMessage(''); setBusy(true);
    try {
      // Las listas de ejemplo (que no existen en la BD) se guardan como INSERT nuevo,
      // sin optimistic lock: si se enviaran originalDate/expectedUpdatedAt, la función
      // save_service buscaría una fila que no existe y fallaría con "La lista cambió".
      const saveAsNew = copy || isExample;
      const result = await save({ data: { date: copy ? copyDate : targetDate, content: display, originalDate: saveAsNew ? null : (service ? date : null), expectedUpdatedAt: saveAsNew ? null : version } });
      recordService(display);
      setChanged(false); setCopyOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['services'] });
      await queryClient.ensureQueryData(servicesOptions(parseDate(result.date).getFullYear()));
      setEditing(false); setMessage('Lista guardada'); onSaved(result.date);
      requestAnimationFrame(() => fitRef.current());
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar. Tus cambios siguen aquí.'); }
    finally { setBusy(false); }
  }
  async function erase() {
    if (!service || !version || !window.confirm('¿Eliminar esta lista completa? Esta acción no se puede deshacer.')) return;
    setBusy(true); setError('');
    try { await remove({ data: { date, updatedAt: version } }); await queryClient.invalidateQueries({ queryKey: ['services'] }); onClose(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo eliminar la lista.'); }
    finally { setBusy(false); }
  }
  useEffect(() => { if (!isAdmin) setEditing(false); }, [isAdmin]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) { if (changed) e.preventDefault(); }
    window.addEventListener('beforeunload', warn); return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);
  function scale(value: number) { setZoom(Math.min(4, Math.max(.35, value))); }
  function fit() {
    const page = sheet.current, area = canvas.current;
    if (!page || !area) return;
    const styles = getComputedStyle(area);
    const availableWidth = area.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
    const availableHeight = area.clientHeight - parseFloat(styles.paddingTop) - parseFloat(styles.paddingBottom);
    if (window.matchMedia('(max-width: 767px)').matches) { setZoom(1); area.scrollTop = 0; return; }
    scale(Math.min(1.4, availableWidth / 960, availableHeight / page.scrollHeight));
    area.scrollTop = 0; area.scrollLeft = 0;
  }
  const fitRef = useRef(fit); fitRef.current = fit;
  useEffect(() => { const frame = requestAnimationFrame(() => fitRef.current()); const resize = () => fitRef.current(); window.addEventListener('resize',resize); return () => { cancelAnimationFrame(frame); window.removeEventListener('resize',resize); }; }, []);
  useEffect(() => {
    const area = canvas.current;
    function wheel(e: WheelEvent) { if(e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(z => Math.min(4,Math.max(.35,z * (e.deltaY < 0 ? 1.08 : 1/1.08)))); } }
    function key(e: KeyboardEvent) { if(!(e.ctrlKey || e.metaKey)) return; if(['+','=','-','0'].includes(e.key)) { e.preventDefault(); if(e.key === '0') fitRef.current(); else setZoom(z => Math.min(4,Math.max(.35,z * (e.key === '-' ? 1/1.2 : 1.2)))); } }
    let pinch: { distance: number; zoom: number } | null = null;
    function distance(e: TouchEvent) { const a=e.touches[0],b=e.touches[1]; return a && b ? Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY) : 0; }
    function touchstart(e: TouchEvent) { if(e.touches.length === 2) pinch={distance:distance(e),zoom}; }
    function touchmove(e: TouchEvent) { if(pinch && pinch.distance > 0 && e.touches.length === 2) { e.preventDefault(); scale(pinch.zoom * distance(e)/pinch.distance); } }
    function touchend() { pinch=null; }
    area?.addEventListener('wheel',wheel,{passive:false}); area?.addEventListener('touchstart',touchstart,{passive:true}); area?.addEventListener('touchmove',touchmove,{passive:false}); area?.addEventListener('touchend',touchend); document.addEventListener('keydown',key);
    return () => { area?.removeEventListener('wheel',wheel); area?.removeEventListener('touchstart',touchstart); area?.removeEventListener('touchmove',touchmove); area?.removeEventListener('touchend',touchend); document.removeEventListener('keydown',key); };
  }, [zoom]);
  return <div className="overlay" onClick={e => { if(e.target === e.currentTarget) close(); }}><div ref={ref} className={`service-panel pdf-viewer ${editing ? "is-editing" : ""}`} role="dialog" aria-modal="true" aria-labelledby="sheet-title">
    <div className="pdf-toolbar"><SourceButton className="pdf-tool close" aria-label="Cerrar" title="Cerrar" onClick={close}><X className="icon" /></SourceButton><div className="pdf-filename"><FileText className="icon" /><span>Lista {DAYS[parsed.getDay()]} {parsed.getDate()} {MONTHS[parsed.getMonth()]} {parsed.getFullYear()}.pdf</span></div><div className="pdf-zoom-controls">
      {isAdmin ? (
        <SourceButton className="pdf-tool ed-toggle" aria-label={editing ? "Ver planilla" : "Editar"} aria-pressed={editing} disabled={busy} onClick={() => { setEditing(e => !e); if (editing) requestAnimationFrame(() => fitRef.current()); }}>
          {editing ? <Check className="icon" /> : <Pencil className="icon" />}
          <span className="ed-toggle-label">{editing ? 'Ver planilla' : 'Editar'}</span>
        </SourceButton>
      ) : (
        <span className="viewer-mode">Modo lectura</span>
      )}
      <SourceButton className="pdf-tool" aria-label="Alejar" title="Alejar" onClick={() => scale(zoom/1.2)}><ZoomOut className="icon" /></SourceButton><span className="pdf-zoom-level">{Math.round(zoom*100)}%</span><SourceButton className="pdf-tool" aria-label="Acercar" title="Acercar" onClick={() => scale(zoom*1.2)}><ZoomIn className="icon" /></SourceButton><SourceButton className="pdf-tool fit" aria-label="Ver página completa" title="Ver página completa" onClick={fit}><Maximize className="icon" /><span className="fit-label">Página completa</span></SourceButton><SourceButton className="pdf-tool" aria-label="Imprimir planilla" title="Imprimir / Guardar como PDF" onClick={() => window.print()}><Printer className="icon" /></SourceButton></div></div>
    {editing && isAdmin && <><div className="service-date-bar"><label htmlFor="service-date">Fecha del servicio</label><input id="service-date" type="date" value={targetDate} onChange={e => { setTargetDate(e.target.value); setChanged(true); }} /></div><ScheduleEditor value={display} onChange={value => { setDisplay(value); setChanged(true); setMessage(''); }} /></>}<div className="pdf-canvas" ref={canvas} hidden={editing}><div className="pdf-stage"><div ref={sheet} className="sheet pdf-page cfa-sheet" style={{ zoom }}>
      <div className="cfa-head"><img src={logo.url} alt="CFA Artes" className="cfa-logo" /><div className="cfa-title" id="sheet-title">CALENDARIO {MONTHS[parsed.getMonth()]?.toUpperCase()}</div></div>
      <div className="cfa-date">{longDate(parsed).toUpperCase()}</div>
      <div className="cfa-body">
        <div className="cfa-col cfa-left">
          <div className="cfa-cell cfa-teal cfa-center cfa-bold">CONVOCADOS</div>
          {display.roles.map((role,i) => <div className="cfa-pair" key={i}><div className="cfa-cell cfa-bold">{role.name}</div><div className={`cfa-cell ${!role.person || /confirmar/i.test(role.person) ? 'cfa-italic' : ''}`}>{role.person || 'A confirmar'}</div></div>)}
          <div className="cfa-cell cfa-teal cfa-center cfa-bold cfa-tall">VOCES</div>
          {display.voces.map((voice,i) => <div className="cfa-cell cfa-center" key={i}>{voice || '—'}</div>)}
          <div className="cfa-fill" />
        </div>
        <div className="cfa-col cfa-right">
          {display.sections.map((section,i) => <div className="cfa-group" key={i}>
            <div className="cfa-row">{i === 0 ? <><div className="cfa-cell cfa-teal cfa-bold">{section.title}</div><div className="cfa-cell cfa-teal cfa-center cfa-bold">VOCES</div></> : <><div className="cfa-cell cfa-teal cfa-bold">{section.title}</div><div className="cfa-cell" /></>}</div>
            {section.songs.map((song,j) => <div className="cfa-row" key={j}><div className="cfa-cell cfa-song"><span>{song.name || '—'}{song.source && ` (${song.source})`}{song.note && <small className="song-note">{song.note}</small>}</span><SongLyricsButton song={song} /></div><div className="cfa-cell cfa-center">{song.lead}</div></div>)}
          </div>)}
          <div className="cfa-fill" />
        </div>
      </div>
    </div></div></div>
    {(error || message) && <div className={error ? "service-feedback error" : "service-feedback success"} role={error ? "alert" : "status"}>{error || message}</div>}
    {isAdmin && <div className="service-actions">
      <div className="save-state">{busy ? 'Guardando…' : changed ? 'Cambios sin guardar' : service ? 'Lista guardada' : 'Nueva lista'}</div>
      <div className="service-action-buttons">
        {service && !isExample && <SourceButton className="action-icon danger" aria-label="Eliminar lista" title="Eliminar lista" disabled={busy} onClick={() => void erase()}><Trash2 /></SourceButton>}
        <SourceButton className="action-icon" aria-label="Copiar a otra fecha" title="Copiar a otra fecha" disabled={busy} onClick={() => setCopyOpen(open => !open)}><Copy /></SourceButton>
        {changed && <SourceButton className="action-icon" aria-label="Descartar cambios" title="Descartar cambios" disabled={busy} onClick={() => { if (window.confirm('¿Descartar los cambios sin guardar?')) { setDisplay(structuredClone(service ?? { roles: defaults.defaultRoles, voces: defaults.defaultVoces, sections: defaults.defaultSections })); setTargetDate(date); setChanged(false); setError(''); } }}><RotateCcw /></SourceButton>}
        <SourceButton className="primary-btn save-list-btn" disabled={busy || (!changed && Boolean(service))} onClick={() => void persist()}><Save className="icon" />Guardar</SourceButton>
      </div>
      {copyOpen && <form className="copy-date-form" onSubmit={e => { e.preventDefault(); void persist(true); }}><label htmlFor="copy-date">Copiar lista a</label><input id="copy-date" type="date" required value={copyDate} onChange={e => setCopyDate(e.target.value)} /><SourceButton className="primary-btn" disabled={busy}><Copy className="icon" />Copiar</SourceButton></form>}
    </div>}
    <div className="pdf-zoom-float"><SourceButton className="pdf-float-btn" aria-label="Alejar" onClick={() => scale(zoom/1.2)}><Minus className="icon" /></SourceButton><span>{Math.round(zoom*100)}%</span><SourceButton className="pdf-float-btn" aria-label="Acercar" onClick={() => scale(zoom*1.2)}><Plus className="icon" /></SourceButton></div>
  </div></div>;
}
