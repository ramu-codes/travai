import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Compass, Copy, Minus, Plus, Send, Sparkles, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { apiRequest } from '../../services/api';
import { tripService } from '../../services/tripService';

const basePlan = { startingLocation: '', destination: '', days: 3, travellers: 1, budget: 20000 };

function Markdown({ text }) {
  const html = DOMPurify.sanitize(marked.parse(text), {
    ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'code', 'h2', 'h3', 'h4', 'blockquote'],
    ALLOWED_ATTR: [],
  });
  return <div className="copilot-markdown" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function FloatingAssistant({ paused }) {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [form, setForm] = useState(basePlan);
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');
  const request = useRef(null);
  const log = useRef(null);
  const launcher = useRef(null);
  const panel = useRef(null);
  const input = useRef(null);
  const match = pathname.match(/^\/(destinations|blogs)\/([^/]+)$/);
  const context = match ? { type: match[1] === 'blogs' ? 'journal' : 'destination', slug: match[2] } : undefined;
  const stateName = new URLSearchParams(search).get('state');
  const destination = context?.type === 'destination' ? context.slug.replaceAll('-', ' ') : stateName || '';
  const visible = open && !paused && !pathname.startsWith('/admin');

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => { if (visible) input.current?.focus({ preventScroll: true }); }, [visible]);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [messages, pending, failure, visible]);

  function reset() {
    request.current?.abort();
    request.current = null;
    setMessages([]); setFailure(null); setPending(false); setQuestion(''); setPlanning(false); setCopyStatus('');
  }

  function minimize() {
    setOpen(false);
    launcher.current?.focus();
  }

  async function send(entry, append = true) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true); setFailure(null); setCopyStatus('');
    if (append) setMessages((value) => [...value.slice(-19), { role: 'user', text: entry.label }]);
    try {
      const answer = entry.plan ? await tripService.generate(entry.plan, controller.signal) :
        await apiRequest('/ai/assistant', { method: 'POST', signal: controller.signal, timeoutMs: 65000, anonymous: true, body: JSON.stringify(entry.body) });
      if (!controller.signal.aborted) setMessages((value) => [...value, { role: 'assistant', text: answer.answer || answer.plan.summary, result: entry.plan ? answer : undefined }]);
    } catch (error) {
      if (!controller.signal.aborted) setFailure({ entry, message: error.message });
    } finally {
      if (request.current === controller) { request.current = null; setPending(false); }
    }
  }

  function submit(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;
    setQuestion('');
    if (/\b(?:create|generate|build|plan)\b.*\b(?:itinerary|trip)\b|\bplan (?:a|my|our) trip\b/i.test(text)) {
      const days = Number(text.match(/\b(\d{1,2})[ -]?days?\b/i)?.[1]);
      setForm({ ...basePlan, destination, days: days >= 1 && days <= 30 ? days : basePlan.days });
      setPlanning(true);
      return;
    }
    send({ label: text, body: { question: text, context, previous: messages.slice(-4).map(({ role, text: value }) => ({ role, text: value })) } });
  }

  function generate(event) {
    event.preventDefault();
    if (pending) return;
    setPlanning(false);
    send({ label: `Plan ${form.days} days in ${form.destination || 'India'}`, plan: form });
  }

  function fullPlan(result) {
    try { sessionStorage.setItem('travai-current-plan', JSON.stringify(result)); } catch { /* router state remains available */ }
    setOpen(false);
    navigate('/planner/results', { state: result });
  }

  if (pathname.startsWith('/admin')) return null;
  const prompt = context?.type === 'journal' ? 'Suggest a trip inspired by this travel guide.' :
    destination ? `What should I see in ${destination} on a budget?` :
    pathname === '/trips' || pathname.startsWith('/planner') ? 'How can I improve my itinerary and budget?' : 'Where should I travel in India?';
  return <>
    <button ref={launcher} data-tour="floating-ai" className="copilot-launch button" aria-controls="travai-copilot" aria-expanded={visible}
      onClick={() => visible ? minimize() : setOpen(true)}><Sparkles size={19} /> Plan with AI</button>
    {visible && <section ref={panel} id="travai-copilot" className="copilot-panel" aria-label="TravAI Copilot"
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); minimize(); } }}>
      <header className="experience-heading"><Compass size={20} /><strong>TravAI Copilot</strong>
        <button className="icon-button" aria-label="New conversation" title="New conversation" onClick={reset}><Plus size={17} /></button>
        <Link className="icon-button" aria-label="Open full planner" title="Open full planner" to="/planner" state={{ initial: planning ? form : { destination } }} onClick={() => setOpen(false)}><ArrowUpRight size={17} /></Link>
        <button className="icon-button" aria-label="Minimize assistant" title="Minimize" onClick={minimize}><Minus size={17} /></button>
        <button className="icon-button" aria-label="Close assistant" title="Close" onClick={minimize}><X size={17} /></button>
      </header>
      <div className="copilot-log" ref={log} role="log" aria-label="Conversation">
        {!messages.length && <><h2>Your personal travel companion</h2><div className="copilot-prompts">
          {[prompt, 'What is the best time to visit?', 'Suggest attractions and hidden gems.', 'Help estimate a travel budget.'].map((item) =>
            <button className="button button--secondary" key={item} onClick={() => { setQuestion(item); input.current?.focus(); }}>{item}</button>)}
        </div></>}
        {messages.map((message, index) => <article className={`copilot-message copilot-${message.role}`} key={index}>
          {message.role === 'user' ? <p>{message.text}</p> : <>
            <Markdown text={message.text || 'Your itinerary is ready.'} />
            {message.result && <><ol>{message.result.plan.itinerary.slice(0, 3).map((day) => <li key={day.day}>{day.title}</li>)}</ol>
              <button className="button button--small" onClick={() => fullPlan(message.result)}>Open Full Plan</button></>}
            <button className="icon-button" aria-label="Copy response" title="Copy response" onClick={async () => {
              try { await navigator.clipboard.writeText(message.text); setCopyStatus('Response copied.'); }
              catch { setCopyStatus('Clipboard unavailable.'); }
            }}><Copy size={15} /></button>
          </>}
        </article>)}
        {pending && <p role="status">TravAI is working on your request…</p>}
        {failure && <div><p role="alert">{failure.message}</p><button className="button button--secondary" onClick={() => send(failure.entry, false)}>Retry</button></div>}
        <span role="status" className="sr-only">{copyStatus}</span>
      </div>
      {planning ? <form className="copilot-plan" aria-label="Plan an itinerary" onSubmit={generate}>
        {Object.entries({ startingLocation: 'Starting city', destination: 'Destination', days: 'Days', travellers: 'Travellers', budget: 'Budget (INR)' }).map(([key, label]) => {
          const limits = { days: [1, 30], travellers: [1, 20], budget: [1000, 10000000] }[key];
          return <label key={key}><span>{label}</span><input required={key !== 'destination'} type={limits ? 'number' : 'text'}
            min={limits?.[0]} max={limits?.[1]} maxLength={100} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} /></label>;
        })}
        <div className="experience-actions"><button className="text-button" type="button" onClick={() => setPlanning(false)}>Back</button><button className="button" disabled={pending}>Generate itinerary</button></div>
      </form> : <form className="copilot-input" onSubmit={submit}>
        <button className="icon-button" type="button" aria-label="Plan a trip" title="Plan a trip" onClick={() => { setForm({ ...basePlan, destination }); setPlanning(true); }}><Compass size={18} /></button>
        <input ref={input} aria-label="Travel question" placeholder="Ask anything about your trip…" maxLength={800} value={question} onChange={(event) => setQuestion(event.target.value)} />
        <button className="icon-button" disabled={pending || !question.trim()} aria-label="Send question"><Send size={17} /></button>
      </form>}
    </section>}
  </>;
}
