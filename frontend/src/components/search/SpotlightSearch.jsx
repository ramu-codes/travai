import { ArrowRight, BookOpen, Clock3, Compass, LoaderCircle, MapPin, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { searchService } from '../../services/searchService';
import ContentImage from '../ui/ContentImage';

const iconByGroup = { destinations: MapPin, states: Compass, journals: BookOpen, categories: Compass };

function readRecent() {
  try { return JSON.parse(localStorage.getItem('travai-recent-searches')) || []; } catch { return []; }
}

export default function SpotlightSearch() {
  const navigate = useNavigate();
  const { key } = useLocation();
  const triggerRef = useRef(null);
  const openerRef = useRef(null);
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [session, setSession] = useState(null);
  const open = session?.key === key;
  const guided = open && session.guided;
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState(readRecent);
  const items = useMemo(() => groups.flatMap((group) => group.items.map((item) => ({ ...item, group: group.key }))), [groups]);

  function close() {
    setSession(null);
    setActive(-1);
    window.setTimeout(() => {
      const opener = openerRef.current;
      (opener?.isConnected ? opener : triggerRef.current)?.focus();
    }, 0);
  }

  function remember(value) {
    const next = [value.trim(), ...recent.filter((item) => item.toLowerCase() !== value.trim().toLowerCase())].filter(Boolean).slice(0, 5);
    setRecent(next);
    localStorage.setItem('travai-recent-searches', JSON.stringify(next));
  }

  function go(href, value = query) {
    remember(value);
    close();
    navigate(href);
  }

  useEffect(() => {
    function openFromPage(event) {
      openerRef.current = event.detail || document.activeElement;
      setSession({ key });
    }
    function shortcut(event) {
      if (document.querySelector('dialog[open]')) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openFromPage(event); }
    }
    function tourSearch(event) {
      openerRef.current = document.querySelector('[data-tour="global-search"]') || triggerRef.current;
      setSession({ key, guided: true });
      if (event.detail?.query) setQuery(event.detail.query);
    }
    function dismiss() {
      setSession(null);
      setQuery('');
      setGroups([]);
      setError('');
      setLoading(false);
    }
    window.addEventListener('travai:search', openFromPage);
    window.addEventListener('travai:close-popovers', dismiss);
    window.addEventListener('travai:tour-search', tourSearch);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('travai:search', openFromPage);
      window.removeEventListener('travai:close-popovers', dismiss);
      window.removeEventListener('travai:tour-search', tourSearch);
      window.removeEventListener('keydown', shortcut);
    };
  }, [key]);

  useEffect(() => {
    if (!open) return undefined;
    inputRef.current?.focus({ preventScroll: true });
    if (guided) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function modalKeys(event) {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const controls = [...(dialogRef.current?.querySelectorAll('button:not(:disabled), input, [href]') || [])];
      if (!controls.length) return;
      const first = controls[0]; const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    window.addEventListener('keydown', modalKeys);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', modalKeys); };
  }, [open, guided]);

  useEffect(() => {
    setActive(-1);
    if (!open || query.trim().length < 2) { setGroups([]); setLoading(false); setError(''); return undefined; }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true); setError('');
      searchService.suggestions(query.trim(), controller.signal)
        .then((data) => { if (!controller.signal.aborted) setGroups(data.groups || []); })
        .catch((requestError) => { if (!controller.signal.aborted) { setGroups([]); setError(requestError.message); } })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 280);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [open, query]);

  function keyDown(event) {
    if (!items.length) return;
    if (event.key === 'ArrowDown') { event.preventDefault(); setActive((value) => (value + 1) % items.length); }
    if (event.key === 'ArrowUp') { event.preventDefault(); setActive((value) => (value <= 0 ? items.length - 1 : value - 1)); }
    if (event.key === 'Enter' && active >= 0) { event.preventDefault(); go(items[active].href, items[active].title); }
  }

  return <>
    <button ref={triggerRef} className="icon-button" type="button" aria-label="Open search" title="Search TravAI" onClick={(event) => { openerRef.current = event.currentTarget; setSession({ key }); }} aria-haspopup="dialog">
      <Search size={19} aria-hidden="true" />
    </button>
    {open && createPortal(<div className={guided ? 'spotlight-backdrop spotlight-backdrop--guided' : 'spotlight-backdrop'} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section ref={dialogRef} className="spotlight" role="dialog" aria-modal={!guided} aria-labelledby="spotlight-title" data-tour="search-dialog">
        <h2 id="spotlight-title" className="sr-only">Search TravAI</h2>
        <form className="spotlight-input" onSubmit={(event) => { event.preventDefault(); if (active >= 0) go(items[active].href, items[active].title); else if (query.trim()) go(`/explore?search=${encodeURIComponent(query.trim())}`); }}>
          <Search aria-hidden="true" />
          <input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={keyDown} placeholder="Search destinations, guides and experiences" aria-label="Search TravAI" autoComplete="off" aria-activedescendant={active >= 0 ? `spotlight-result-${active}` : undefined} />
          {loading && <LoaderCircle className="spin" aria-label="Searching" />}
          <button className="spotlight-search-button" type="submit" disabled={!query.trim()} aria-label="View search results"><ArrowRight /></button>
          <button className="icon-button" type="button" onClick={close} aria-label="Close search"><X /></button>
        </form>
        <div className="spotlight-results" role="listbox" aria-label="Search suggestions">
          {query.trim().length < 2 && <div className="spotlight-recents"><p>Recent searches</p>{recent.length ? recent.map((term) => <button key={term} onClick={() => setQuery(term)}><Clock3 />{term}</button>) : <span>Start typing to search the published TravAI catalogue.</span>}</div>}
          {error && <p className="spotlight-message" role="alert">{error}</p>}
          {!loading && !error && query.trim().length >= 2 && !items.length && <p className="spotlight-message">No matching destinations or stories found.</p>}
          {groups.map((group) => { const Icon = iconByGroup[group.key] || Search; return <div className="spotlight-group" key={group.key}><p><Icon />{group.label}</p>{group.items.map((item) => { const index = items.findIndex((entry) => entry.group === group.key && entry.id === item.id); return <button id={`spotlight-result-${index}`} role="option" aria-selected={index === active} className={index === active ? 'is-active' : ''} key={item.id} onMouseEnter={() => setActive(index)} onClick={() => go(item.href, item.title)}>{item.image ? <ContentImage src={item.image} alt="" /> : <span className="spotlight-result-icon"><Icon /></span>}<span><strong>{item.title}</strong><small>{item.subtitle}</small></span><ArrowRight /></button>; })}</div>; })}
        </div>
      </section>
    </div>, document.body)}
  </>;
}
