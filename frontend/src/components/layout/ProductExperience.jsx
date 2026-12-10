import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import { Bell, BellRing, BookOpen, ChevronLeft, ChevronRight, Compass, LayoutDashboard, MapPinned, Search, Sparkles, X } from 'lucide-react';

const publicSteps = [
  { path: '/', target: '[data-tour="search-dialog"]', icon: Search, title: 'Search across TravAI', description: 'Try “Manali” to see live destination and Travel Journal suggestions, then open any result.', action: 'Open search', prepare: () => window.dispatchEvent(new CustomEvent('travai:tour-search', { detail: { query: 'Manali' } })) },
  { path: '/explore', target: '[data-tour="destination-filters"]', icon: Compass, title: 'Shape your discovery', description: 'Choose a state, experience, budget and sort order. The results update from the published catalogue.' },
  { path: () => sessionStorage.getItem('travai-tour-destination') || '/destinations/manali', target: '[data-tour="destination-summary"]', icon: MapPinned, title: 'Know before you go', description: 'Meet the destination, then scroll for photos, attractions, travel information and trip estimates.' },
  { path: '/blogs', target: '[data-tour="journal-filters"]', icon: BookOpen, title: 'Explore the Travel Journal', description: 'Search genuine published stories, browse categories and open a guide for deeper recommendations.' },
  { path: '/planner', routeState: { initial: { startingLocation: 'Delhi', destination: 'Manali', days: '5', travellers: '2', budget: '15000' } }, target: '.planner-form .form-actions', icon: Sparkles, title: 'Build a thoughtful itinerary', description: 'Try Delhi to Manali for 5 days on ₹15,000. Continue to review your preferences. The tour never generates a plan automatically.' },
  { path: '/about', target: '[data-tour="admin-demo-link"]', icon: LayoutDashboard, title: 'See how TravAI is managed', description: 'Explore a realistic admin workspace with fictional data. Every change stays in memory and resets without touching production.', action: 'Open Admin Demo', actionHref: '/admin/demo' },
];

const storageKey = 'travai-onboarding-v2';
const notificationKey = 'travai-notification-read-v1';
const defaults = { welcomed: false, complete: false, skipped: false, index: 0 };

function readLocal(key, fallback) {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key)) }; }
  catch { return fallback; }
}

function normalizeStep(step) {
  if (!Array.isArray(step)) return step;
  const [path, target, title, description] = step;
  return { path, target, title, description, icon: Compass };
}

export function ExperienceDialog({ children, label, onClose, className = '' }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    return () => {
      if (node.open) node.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(<dialog ref={dialog} className={`experience-dialog ${className}`} aria-label={label}
    onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.currentTarget === event.target) onClose(); }}>
    <div className="experience-dialog-body">{children}</div>
  </dialog>, document.body);
}

function rememberDestination() {
  const href = location.pathname.startsWith('/destinations/') ? location.pathname : document.querySelector('.destination-card a[href^="/destinations/"]')?.getAttribute('href');
  if (href) sessionStorage.setItem('travai-tour-destination', href);
}

const margin = 20;
const gap = 18;

function placeTour(target, cardHeight, width, height, headerBottom, dock) {
  const cardWidth = Math.min(380, width - margin * 2);
  const topLimit = Math.max(margin, headerBottom + 8);
  const bottomLimit = height - margin;
  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  const fallback = {
    left: (width - cardWidth) / 2,
    bottom: margin,
    width: cardWidth,
  };
  if (!target || dock || width < 600) return fallback;

  const { left, right, top, bottom } = target;
  const centeredX = clamp((left + right - cardWidth) / 2, margin, width - margin - cardWidth);
  const centeredY = clamp((top + bottom - cardHeight) / 2, topLimit, bottomLimit - cardHeight);
  const positions = [
    { space: bottomLimit - bottom, need: cardHeight, left: centeredX, top: bottom + gap },
    { space: top - topLimit, need: cardHeight, left: centeredX, top: top - gap - cardHeight },
    { space: width - margin - right, need: cardWidth, left: right + gap, top: centeredY },
    { space: left - margin, need: cardWidth, left: left - gap - cardWidth, top: centeredY },
  ];
  const fit = positions.find(({ space, need }) => space >= need + gap);
  return fit && bottomLimit - topLimit >= cardHeight
    ? { left: fit.left, top: fit.top, bottom: 'auto', width: cardWidth }
    : fallback;
}

function useTourLayout(selector, card, active, dock, routeKey) {
  const [layout, setLayout] = useState(null);
  useLayoutEffect(() => {
    const node = card.current;
    let target;
    let frame;
    let lastViewport;
    const headers = [...document.querySelectorAll('.site-header, .experience-announcement, .cms-header')];
    const observed = new ResizeObserver(schedule);
    observed.observe(node);
    headers.forEach((header) => observed.observe(header));

    function measure() {
      const width = document.documentElement.clientWidth;
      const height = window.innerHeight;
      const viewport = `${width}x${height}`;
      const resized = lastViewport !== undefined && lastViewport !== viewport;
      lastViewport = viewport;
      const headerBottom = Math.max(0, ...headers.map((header) => header.getBoundingClientRect().bottom));
      const next = active && [...document.querySelectorAll(selector)].find((element) => element.getClientRects().length);
      const cardHeight = node.offsetHeight;
      if (dock) {
        const reserve = cardHeight + margin * 2;
        document.body.style.setProperty('--tour-search-reserve', `${reserve}px`);
        document.body.style.setProperty('--tour-search-top', `${height - reserve - headerBottom >= 180 ? headerBottom + 12 : margin}px`);
      }
      const changedTarget = next !== target;
      if (changedTarget) {
        if (target) observed.unobserve(target);
        target = next;
        if (target) observed.observe(target);
      }
      const pinned = target && target.closest('.cms-header, .site-header, .experience-announcement');
      if (target && !pinned && !dock && (changedTarget || resized)) {
        const box = target.getBoundingClientRect();
        const room = Math.max(40, height - headerBottom - cardHeight - margin * 2);
        const inset = Math.max(gap, (room - box.height) / 2);
        const destination = window.scrollY + box.top - headerBottom - inset;
        const instant = resized || matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: Math.max(0, destination), behavior: instant ? 'instant' : 'smooth' });
      }

      const box = target?.getBoundingClientRect?.();
      let rect;
      if (box) {
        const left = Math.max(8, box.left - 6);
        const top = Math.max(pinned || dock ? 8 : headerBottom, box.top - 6);
        const right = Math.min(width - 8, box.right + 6);
        const bottom = Math.min(height - 8, box.bottom + 6);
        if (right > left && bottom > top) rect = { left, top, right, bottom };
      }
      const position = placeTour(rect, cardHeight, width, height, headerBottom, dock);
      if (rect && position.top === undefined) {
        rect.bottom = Math.min(rect.bottom, height - margin - cardHeight - gap);
        if (rect.bottom <= rect.top) rect = undefined;
      }
      setLayout({ routeKey, selector, position, rect });
    }

    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observed.disconnect();
      mutations.disconnect();
      window.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      if (dock) {
        document.body.style.removeProperty('--tour-search-reserve');
        document.body.style.removeProperty('--tour-search-top');
      }
    };
  }, [selector, card, active, dock, routeKey]);

  return layout?.routeKey === routeKey && layout.selector === selector ? layout : null;
}

export function GuidedTour({ steps, index, setIndex, onClose, onFinish }) {
  const normalized = useMemo(() => steps.map(normalizeStep), [steps]);
  const step = normalized[index];
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const card = useRef(null);
  const heading = useRef(null);
  const Icon = step.icon || Compass;
  const path = typeof step.path === 'function' ? step.path() : step.path;
  const dock = Boolean(step.prepare) && pathname === path;
  const selector = pathname.startsWith('/destinations/') && index === 0 && step.prepare
    ? '[data-tour="destination-summary"]'
    : step.target;
  const layout = useTourLayout(selector, card, true, dock, key);

  const enterStep = useEffectEvent(() => {
    window.dispatchEvent(new Event('travai:close-popovers'));
    if (steps === publicSteps || pathname !== path) {
      navigate(path, { replace: pathname === path, state: step.routeState });
    }
  });
  useEffect(() => { enterStep(); }, [index]);
  const prepare = step.prepare;
  useEffect(() => {
    if (!dock) return;
    const frame = requestAnimationFrame(() => prepare());
    return () => {
      cancelAnimationFrame(frame);
      window.dispatchEvent(new Event('travai:close-popovers'));
    };
  }, [dock, key, prepare]);

  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [index]);
  function changeStep(next) {
    if (steps === publicSteps && next === 2) rememberDestination();
    if (next === normalized.length) onFinish();
    else setIndex(next);
  }
  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) onClose();
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  const rect = layout?.rect;
  return createPortal(<div className="tour-layer" role="dialog" aria-modal="false" aria-label="TravAI product tour">
    {rect && <div className="tour-spotlight" aria-hidden="true" style={{ top: rect.top, left: rect.left, width: rect.right - rect.left, height: rect.bottom - rect.top }} />}
    <section ref={card} className="tour-card" style={layout?.position} onKeyDown={(event) => {
      if (event.key === 'ArrowLeft' && index > 0) {
        event.preventDefault();
        changeStep(index - 1);
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        changeStep(index + 1);
      }
    }}>
      <header className="tour-card__header"><span className="tour-icon"><Icon size={18} /></span><span>Step {index + 1} of {normalized.length}</span><button className="icon-button" onClick={onClose} aria-label="Close tour"><X size={17} /></button></header>
      <div className="tour-segments" aria-label={`Tour progress: ${index + 1} of ${normalized.length}`}>{normalized.map((_, item) => <span className={item <= index ? 'is-active' : ''} key={item} />)}</div>
      <h2 ref={heading} tabIndex={-1}>{step.title}</h2><p>{step.description}</p>
      {step.action && (step.actionHref ? <Link className="button tour-action" to={step.actionHref}>{step.action}</Link> : <button className="button tour-action" onClick={() => pathname === path ? prepare?.() : navigate(path)}>{step.action}</button>)}
      <footer className="tour-card__actions"><button className="text-button" onClick={onClose}>Skip tour</button><button className="icon-button" disabled={!index} aria-label="Previous step" onClick={() => changeStep(index - 1)}><ChevronLeft /></button><button className="button" onClick={() => changeStep(index + 1)}>{index + 1 === normalized.length ? 'Explore TravAI' : 'Next'}<ChevronRight size={16} /></button></footer>
    </section>
  </div>, document.body);
}

function NotificationCenter({ startTour }) {
  const [open, setOpen] = useState(false); const [read, setRead] = useState(() => readLocal(notificationKey, {})); const panel = useRef(null);
  const items = [
    { id: 'welcome', title: 'Welcome to TravAI', copy: 'Discover destinations and plan a thoughtful journey.', href: '/' },
    { id: 'tour', title: 'Explore the interactive product tour', copy: 'See search, discovery, journals and planning in six short steps.', action: startTour },
    { id: 'admin', title: 'Try the Admin Dashboard Demo', copy: 'Use fictional records in a safe, isolated workspace.', href: '/admin/demo' },
    { id: 'planner', title: 'Discover the AI Travel Planner', copy: 'Build a trip from your route, budget and interests.', href: '/planner' },
  ];
  const unread = items.filter((item) => !read[item.id]).length;
  useEffect(() => { localStorage.setItem(notificationKey, JSON.stringify(read)); }, [read]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (!panel.current?.contains(event.target)) setOpen(false); };
    const dismiss = () => setOpen(false);
    const escape = (event) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', escape);
    window.addEventListener('travai:close-popovers', dismiss);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); window.removeEventListener('travai:close-popovers', dismiss); };
  }, [open]);
  const select = (item) => { setRead((value) => ({ ...value, [item.id]: true })); setOpen(false); item.action?.(); };
  return <div className="notification-center" ref={panel}><button className="announcement-icon" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>{unread ? <BellRing size={18} /> : <Bell size={18} />}{unread > 0 && <span className="notification-count">{unread}</span>}</button>
    {open && <section className="notification-panel" aria-label="Notifications"><header><div><strong>Updates</strong><small>{unread ? `${unread} unread` : 'You’re all caught up'}</small></div><button className="text-button" disabled={!unread} onClick={() => setRead(Object.fromEntries(items.map((item) => [item.id, true])))}>Mark all as read</button></header><div className="notification-list">{items.map((item) => { const content = <><span className={`notification-dot ${read[item.id] ? 'is-read' : ''}`} /><span><strong>{item.title}</strong><small>{item.copy}</small></span></>; return item.href ? <Link key={item.id} to={item.href} onClick={() => select(item)}>{content}</Link> : <button key={item.id} onClick={() => select(item)}>{content}</button>; })}</div></section>}
  </div>;
}

function AnnouncementBar({ startTour, demo, message }) {
  return <aside className="experience-announcement" aria-label="TravAI updates"><div className="announcement-message"><span className="announcement-badge">TravAI Updates</span><span>{message || 'Discover TravAI — experience our interactive product tour and explore the admin dashboard.'}</span></div><div className="announcement-actions">{startTour && <button onClick={startTour}><Compass size={16} />Take a Tour</button>}{demo && <Link to="/admin/demo" data-tour="admin-demo-link"><LayoutDashboard size={16} />Admin Demo</Link>}<NotificationCenter startTour={startTour} /></div></aside>;
}

export default function ProductExperience({ children, renderFooter, settings = {} }) {
  const [saved, setSaved] = useState(() => readLocal(storageKey, defaults)); const [mode, setMode] = useState(null);
  const { pathname } = useLocation(); const navigate = useNavigate(); const publicPage = !pathname.startsWith('/admin');
  const welcome = pathname === '/' && !saved.welcomed && !mode && settings.welcome !== false;
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(saved)); }, [saved]);
  const offerTour = settings.tour !== false; const offerDemo = settings.demo !== false;
  const index = Number.isInteger(saved.index) && publicSteps[saved.index] ? saved.index : 0;
  const dismiss = () => setSaved((value) => ({ ...value, welcomed: true }));
  const start = () => { setSaved((value) => ({ ...value, welcomed: true, index: 0 })); setMode('tour'); };
  const closeTour = () => { setSaved((value) => ({ ...value, skipped: true })); setMode(null); };
  return <>{publicPage && <AnnouncementBar startTour={offerTour ? start : undefined} demo={offerDemo} message={settings.message} />}
    {children(offerTour ? start : undefined, Boolean(welcome || mode), offerDemo)}{renderFooter(offerTour && publicPage ? start : undefined, offerDemo && publicPage)}
    {welcome && <ExperienceDialog label="Welcome to TravAI" onClose={dismiss}><div className="experience-heading"><Compass /><span>TravAI</span><button className="icon-button" onClick={dismiss} aria-label="Close welcome"><X size={18} /></button></div><h2>Welcome to TravAI</h2><p>Discover destinations, plan a trip with AI and find travel stories worth following.</p><div className="experience-actions">{offerTour && <button className="button" onClick={start}>Take the tour <small>~2 minutes</small></button>}<button className="button button--secondary" onClick={dismiss}>Explore on my own</button>{offerDemo && <Link className="text-button" to="/admin/demo" onClick={dismiss}>Open Admin Demo</Link>}</div></ExperienceDialog>}
    {mode === 'tour' && <GuidedTour steps={publicSteps} index={index} setIndex={(next) => setSaved((value) => ({ ...value, index: next }))} onClose={closeTour} onFinish={() => { setSaved((value) => ({ ...value, complete: true, skipped: false, index: 0 })); setMode(null); navigate('/'); }} />}
  </>;
}
