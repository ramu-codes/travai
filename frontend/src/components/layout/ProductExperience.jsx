import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowRight, ChevronLeft, ChevronRight, Compass, X } from 'lucide-react';

const steps = [
  ['/', '[data-tour="global-search"]', 'Find your next destination', 'Open search to see live suggestions from destinations and the Travel Journal. Select a suggestion to go straight to it.'],
  ['/explore', '[data-tour="destination-filters"]', 'Explore destinations', 'Narrow the catalogue by state, experience or budget, then open a destination for details.'],
  ['/planner', '[data-tour="planner-progress"]', 'Build an itinerary', 'Enter your starting city, duration, budget and interests to generate a personalised plan. Sign in to save it to My Trips.'],
  ['/blogs', '[data-tour="journal-filters"]', 'Read the Travel Journal', 'Search stories and guides, filter by category and open an article to read it in full.'],
  ['/blogs', '[data-tour="floating-ai"]', 'Plan from where you are', 'Open the assistant for quick travel advice or a structured itinerary. Your conversation stays open as you browse.'],
  ['/blogs', '[data-tour="navigation"]', 'Make TravAI yours', 'Use the navigation to switch themes. When signed in, the account menu opens your profile, settings and saved trips.'],
];
const key = 'travai-onboarding-v1';
const defaults = { welcomed: false, dismissed: false, complete: false, index: 0 };

function read() {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(key)) }; }
  catch { return defaults; }
}

export function ExperienceDialog({ children, label, onClose, className = '', highlight }) {
  const dialog = useRef(null);
  useEffect(() => {
    const node = dialog.current;
    const previous = document.activeElement;
    node.showModal();
    return () => {
      node.close();
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(<dialog ref={dialog} className={`experience-dialog ${className}`}
    aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.currentTarget === event.target) onClose(); }}>
    {highlight && <div className="tour-highlight" style={highlight} />}
    <div className="experience-dialog-body">{children}</div>
  </dialog>, document.body);
}

export function GuidedTour({ steps, index, setIndex, onClose, onFinish }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [path, selector, title, description] = steps[index];
  const [highlight, setHighlight] = useState(null);
  const heading = useRef(null);
  useEffect(() => {
    if (pathname !== path) { navigate(path); return; }
    let target;
    function position() {
      const next = document.querySelector(selector);
      if (!next || !next.getClientRects().length) return;
      if (next !== target) {
        target = next;
        target.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
      const rect = target.getBoundingClientRect();
      setHighlight({ selector, top: Math.max(0, rect.top - 5), left: Math.max(0, rect.left - 5),
        width: Math.min(innerWidth - Math.max(0, rect.left - 5), rect.width + 10),
        height: Math.min(innerHeight - Math.max(0, rect.top - 5), rect.height + 10) });
    }
    const observer = new MutationObserver(position);
    observer.observe(document.querySelector('#root'), { childList: true, subtree: true });
    const frame = requestAnimationFrame(position);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [navigate, pathname, path, selector]);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [index]);
  const rect = highlight?.selector === selector && pathname === path ? highlight : null;
  const below = rect && rect.top < innerHeight / 2;
  return <ExperienceDialog label="Guided tour" onClose={onClose} className={`tour-dialog ${below ? 'tour-below' : 'tour-above'}`}
    highlight={rect && { top: rect.top, left: rect.left, width: rect.width, height: rect.height }}>
    <div className="experience-heading"><Compass size={21} /><span>Step {index + 1} of {steps.length}</span><button className="icon-button" onClick={onClose} aria-label="Close tour"><X size={18} /></button></div>
    <h2 ref={heading} tabIndex={-1}>{title}</h2>
    <p>{description}</p>
    <progress value={index + 1} max={steps.length} aria-label="Tour progress" />
    <div className="experience-actions">
      <button className="text-button" onClick={onClose}>Skip for now</button>
      <button className="icon-button" disabled={!index} aria-label="Previous step" onClick={() => setIndex(index - 1)}><ChevronLeft /></button>
      <button className="button" onClick={() => index + 1 === steps.length ? onFinish() : setIndex(index + 1)}>{index + 1 === steps.length ? 'Finish' : 'Next'}<ChevronRight size={16} /></button>
    </div>
  </ExperienceDialog>;
}

export default function ProductExperience({ children, renderFooter, settings = {} }) {
  const [saved, setSaved] = useState(read);
  const [mode, setMode] = useState(null);
  const { pathname } = useLocation();
  const welcome = pathname === '/' && !saved.welcomed && !mode && settings.welcome !== false;
  const publicPage = !pathname.startsWith('/admin');
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* storage is optional */ }
  }, [saved]);
  function dismiss() { setSaved((value) => ({ ...value, welcomed: true })); }
  function start() {
    setSaved((value) => ({ ...value, welcomed: true, index: value.complete ? 0 : value.index }));
    setMode('tour');
  }
  const offerTour = settings.tour !== false;
  const offerDemo = settings.demo !== false;
  const index = Number.isInteger(saved.index) && steps[saved.index] ? saved.index : 0;
  return <>
    {publicPage && !welcome && !saved.complete && !saved.dismissed && settings.announcement !== false && (offerTour || offerDemo) &&
      <aside className="experience-announcement" aria-label="TravAI announcement">
        {offerTour && <button onClick={start}><span className="announcement-intro">{settings.message || 'New to TravAI?'} </span>{index ? 'Resume tour' : 'Take a quick tour'} <ArrowRight size={14} /></button>}
        {offerDemo && <Link to="/admin/demo">Admin Demo <ArrowRight size={14} /></Link>}
        <button className="announcement-dismiss" aria-label="Dismiss announcement" onClick={() => setSaved((value) => ({ ...value, dismissed: true }))}><X size={16} /></button>
      </aside>}
    {children(offerTour ? start : undefined, Boolean(welcome || mode), offerDemo)}
    {renderFooter(offerTour && publicPage ? start : undefined, offerDemo && publicPage)}
    {welcome && <ExperienceDialog label="Welcome to TravAI" onClose={dismiss}>
      <div className="experience-heading"><Compass /><span>TravAI</span><button className="icon-button" onClick={dismiss} aria-label="Close welcome"><X size={18} /></button></div>
      <h2>Welcome to TravAI</h2>
      <p>Discover destinations, plan a trip with AI and find travel stories worth following.</p>
      <div className="experience-actions">
        {offerTour && <button className="button" onClick={start}>Take a quick tour <small>~1 minute</small></button>}
        <button className="button button--secondary" onClick={dismiss}>Explore on my own</button>
        {offerDemo && <Link className="text-button" to="/admin/demo" onClick={dismiss}>Explore Admin Demo</Link>}
      </div>
    </ExperienceDialog>}
    {mode === 'tour' && <GuidedTour steps={steps} index={index}
      setIndex={(next) => setSaved((value) => ({ ...value, index: next }))}
      onClose={() => setMode(null)} onFinish={() => { setSaved((value) => ({ ...value, complete: true, index: 0 })); setMode(null); }} />}
  </>;
}
