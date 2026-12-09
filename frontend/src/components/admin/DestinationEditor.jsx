import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import ContentImage from '../ui/ContentImage';

const general = { name: 'Name', state: 'State', city: 'City', tagline: 'Tagline', description: 'Description', categories: 'Categories' };
const travel = { nearestAirport: 'Nearest airport', nearestRailway: 'Nearest rail station', bestTime: 'Best time to visit', durationNeeded: 'Suggested duration', estimatedCost: 'Estimated cost', weather: 'Weather', tips: 'Travel tips' };
const lists = {
  attractions: { label: 'Attraction', required: 'name', fields: { name: 'Name', fee: 'Entry fee', timing: 'Opening hours', description: 'Description', location: 'Location', duration: 'Duration', bestTime: 'Best time', image: 'Image URL', mapUrl: 'Map URL', tips: 'Travel tips' } },
  hotels: { label: 'Hotel', required: 'name', fields: { name: 'Name', price: 'Estimated price', rating: 'Rating (0–5)', tier: 'Accommodation category' } },
  transport: { label: 'Transport option', required: 'type', fields: { type: 'Transport type', from: 'Route or starting point', cost: 'Estimated cost', time: 'Travel time' } },
  sources: { label: 'Source', required: 'label', fields: { label: 'Credit or source name', url: 'Source URL' } },
};
const tabs = [['general', 'General'], ['media', 'Media'], ['attractions', 'Attractions'], ['hotels', 'Hotels'], ['transport', 'Transport'], ['youtubeVideos', 'Videos'], ['travel', 'Travel information'], ['publishing', 'Publishing']];
const urlFields = new Set(['image', 'mapUrl', 'url']);

function secureUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}

function videoId(value) {
  try {
    const url = new URL(value);
    if (!secureUrl(value)) return null;
    const id = url.hostname === 'youtu.be' ? url.pathname.split('/')[1] :
      ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname) ?
        (url.pathname === '/watch' ? url.searchParams.get('v') : url.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)$/)?.[1]) : null;
    return /^[\w-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}

function initial(record) {
  return {
    ...Object.fromEntries(Object.keys({ ...general, ...travel }).map((key) => [key, record[key] ?? (['tips', 'categories'].includes(key) ? [] : '')])),
    ...Object.fromEntries(Object.keys(lists).map((key) => [key, record[key] ?? []])),
    images: record.images ?? [], imageAlt: record.imageAlt ?? '', gallery: record.gallery ?? [], youtubeVideos: record.youtubeVideos ?? [],
    showOnHomepage: Boolean(record.showOnHomepage), status: record.status || 'Draft', budgetTier: record.budgetTier || 'Medium',
  };
}

function TextList({ label, values, onChange, preview, itemLabel = label, addLabel = `Add ${itemLabel}`, moveTitle = 'Move earlier' }) {
  return <fieldset className="visual-list">
    <legend>{label}</legend>
    {values.map((value, index) => <div className="visual-list-row" key={index}>
      {preview?.(value)}
      <input aria-label={`${itemLabel} ${index + 1}`} value={value} onChange={(event) => onChange(values.map((item, i) => i === index ? event.target.value : item))} />
      {index > 0 && <button className="icon-button" type="button" aria-label={`${moveTitle} ${index + 1}`} title={moveTitle} onClick={() => {
        const reordered = [...values];
        [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
        onChange(reordered);
      }}><ArrowUp size={16} /></button>}
      <button className="icon-button danger-button" type="button" aria-label={`Remove ${itemLabel} ${index + 1}`}
        onClick={() => onChange(values.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
    </div>)}
    <button className="button button--secondary" type="button" onClick={() => onChange([...values, ''])}><Plus size={16} />{addLabel}</button>
  </fieldset>;
}

function Fields({ fields, values, onChange }) {
  return <div className="editor-field-grid">{Object.entries(fields).map(([key, label]) => {
    const fieldId = values[key] ?? '';
    if (['tips', 'categories'].includes(key)) return <TextList key={key} label={label} itemLabel={key === 'tips' ? 'Tip' : 'Category'}
      values={values[key] || []} onChange={(items) => onChange(key, items)} />;
    return <label key={key} className={key === 'description' ? 'editor-wide' : ''}><span>{label}</span>
      {key === 'description' ? <textarea rows={4} value={fieldId} onChange={(event) => onChange(key, event.target.value)} /> :
        <input type={key === 'rating' ? 'number' : 'text'} min={key === 'rating' ? 0 : undefined} max={key === 'rating' ? 5 : undefined}
          step={key === 'rating' ? 'any' : undefined} value={fieldId} onChange={(event) => onChange(key, event.target.value)} />}
    </label>;
  })}</div>;
}

function RecordList({ config, values, onChange }) {
  function move(index, offset) {
    const next = [...values];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return <div className="visual-records">
    <button type="button" className="button button--secondary" onClick={() => onChange([...values, {}])}><Plus size={17} />Add {config.label}</button>
    {!values.length && <p>No {config.label.toLowerCase()} entries yet.</p>}
    {values.map((record, index) => <article key={record._id || index} className="visual-record glass">
      <div className="admin-panel__heading"><h3>{record.name || record.label || record.type || `${config.label} ${index + 1}`}</h3>
        <div className="experience-actions">
          <button className="icon-button" type="button" disabled={!index} aria-label={`Move ${config.label} up`} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
          <button className="icon-button" type="button" disabled={index === values.length - 1} aria-label={`Move ${config.label} down`} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
          <button className="text-button danger-button" type="button" onClick={() => onChange(values.filter((_, i) => i !== index))}>Remove {config.label}</button>
        </div>
      </div>
      <Fields fields={config.fields} values={record} onChange={(key, value) => onChange(values.map((item, i) => i === index ? { ...item, [key]: value } : item))} />
    </article>)}
  </div>;
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function buildPatch(values, original, creating) {
  for (const key of ['name', 'state', 'description']) {
    if (!values[key].trim()) throw { tab: 'general', message: `Enter a destination ${general[key].toLowerCase()}.` };
  }
  const patch = {};
  for (const [key, value] of Object.entries(values)) {
    if (!creating && same(value, original[key])) continue;
    if (lists[key]) {
      const { required, label } = lists[key];
      patch[key] = value.map((record, index) => {
        if (same(record, original[key].find((item) => item._id && item._id === record._id))) return record;
        const location = key === 'sources' ? 'media' : key;
        if (!record[required]?.trim()) throw { tab: location, message: `${label} ${index + 1} needs a ${required}.` };
        const item = { ...record };
        for (const field of Object.keys(lists[key].fields)) {
          if (urlFields.has(field) && (item[field] || key === 'sources') && !secureUrl(item[field])) {
            const old = original[key].find((entry) => entry._id && entry._id === item._id);
            if (!old || old[field] !== item[field]) throw { tab: location, message: `${label} ${index + 1} needs a valid HTTPS ${lists[key].fields[field].toLowerCase()}.` };
          }
        }
        if (key === 'hotels' && item.rating !== undefined) {
          if (item.rating === '') item.rating = null;
          else if (!Number.isFinite(Number(item.rating)) || Number(item.rating) < 0 || Number(item.rating) > 5) throw { tab: key, message: 'Enter a hotel rating between 0 and 5.' };
          else item.rating = Number(item.rating);
        }
        if (item.tips) item.tips = item.tips.map((tip) => tip.trim()).filter(Boolean);
        return item;
      });
    } else if (Array.isArray(value)) {
      const items = value.map((item) => item.trim()).filter(Boolean);
      const invalid = items.some((item) => !original[key].includes(item) && (
        key === 'youtubeVideos' ? !videoId(item) : ['images', 'gallery'].includes(key) && !secureUrl(item)
      ));
      if (invalid) throw { tab: key === 'youtubeVideos' ? key : 'media', message: key === 'youtubeVideos' ? 'Enter a supported HTTPS YouTube video URL.' : 'Enter a valid HTTPS media URL.' };
      patch[key] = items;
    } else patch[key] = typeof value === 'string' ? value.trim() : value;
  }
  return patch;
}

export default function DestinationEditor({ record, onClose, onSave, service, demo, dirtyRef }) {
  const [original] = useState(() => initial(record));
  const [values, setValues] = useState(original);
  const [tab, setTab] = useState('general');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const dirty = !same(original, values);
  useEffect(() => {
    dirtyRef.current = dirty || busy || uploading;
    return () => { dirtyRef.current = false; };
  }, [dirty, busy, uploading, dirtyRef]);
  useEffect(() => {
    if (!dirty) return;
    function warn(event) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function change(key, value) { setValues((current) => ({ ...current, [key]: value })); }
  async function submit(event) {
    event.preventDefault();
    setError('');
    try {
      const payload = buildPatch(values, original, !record._id);
      if (!Object.keys(payload).length) { onClose(true); return; }
      setBusy(true);
      await onSave(record._id, payload);
    } catch (failure) {
      if (failure.tab) setTab(failure.tab);
      setError(failure.message);
    } finally { setBusy(false); }
  }

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Select a JPEG, PNG, WebP or GIF up to 5 MB.');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const { url } = await service.uploadImage(file);
      setValues((current) => ({ ...current, images: [...current.images, url] }));
    } catch (failure) { setError(failure.message); }
    finally { setUploading(false); }
  }

  const fieldSet = tab === 'general' ? general : travel;
  return <form className="destination-editor glass" id="destination-editor" onSubmit={submit}>
    <div className="destination-editor-heading">
      <button type="button" className="icon-button" title="Back to destinations" aria-label="Back to destinations" disabled={busy || uploading}
        onClick={() => onClose(false, dirty)}><ArrowLeft size={19} /></button>
      <h2>{record._id ? `Edit Destination: ${record.name}` : 'Add Destination'}</h2>
      <button className="button" type="submit" disabled={busy || uploading}><Save size={17} />{busy ? 'Saving…' : record._id ? 'Save changes' : 'Create destination'}</button>
    </div>
    <nav className="editor-sections" aria-label="Destination editor sections">{tabs.map(([id, label]) => <button key={id} type="button"
      aria-pressed={id === tab} onClick={() => setTab(id)}>{label}</button>)}</nav>
    {error && <p className="form-error" role="alert">{error}</p>}
    {(tab === 'general' || tab === 'travel') && <Fields fields={fieldSet} values={values} onChange={change} />}
    {lists[tab] && <RecordList config={lists[tab]} values={values[tab]} onChange={(items) => change(tab, items)} />}
    {tab === 'media' && <>
      <TextList label="Destination photos" itemLabel="Photo URL" addLabel="Add image URL" moveTitle="Move toward cover" values={values.images} onChange={(items) => change('images', items)}
        preview={(value) => <div className="editor-thumbnail"><ContentImage src={secureUrl(value) ? value : ''} alt="" /></div>} />
      <p className="fine-print">The first destination photo is used as the cover. Move a photo upward to change its priority.</p>
      <label><span>Cover image alternative text</span><input maxLength={180} value={values.imageAlt} onChange={(event) => change('imageAlt', event.target.value)} /></label>
      {!demo && <label><span>{uploading ? 'Uploading image…' : 'Upload to configured media storage'}</span><input type="file" disabled={uploading}
        accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} /></label>}
      <TextList label="Gallery" itemLabel="Gallery URL" values={values.gallery} onChange={(items) => change('gallery', items)} />
      <h3>Image credits and sources</h3><RecordList config={lists.sources} values={values.sources} onChange={(items) => change('sources', items)} />
    </>}
    {tab === 'youtubeVideos' && <TextList label="Travel videos" itemLabel="Video URL" addLabel="Add video" values={values.youtubeVideos}
      onChange={(items) => change('youtubeVideos', items)} preview={(value) => videoId(value) && <div className="editor-thumbnail"><ContentImage src={`https://i.ytimg.com/vi/${videoId(value)}/mqdefault.jpg`} alt="" /></div>} />}
    {tab === 'publishing' && <div className="editor-field-grid">
      <label><span>Publication status</span><select value={values.status} onChange={(event) => change('status', event.target.value)}><option>Draft</option><option>Published</option></select></label>
      <label><span>Budget tier</span><select value={values.budgetTier} onChange={(event) => change('budgetTier', event.target.value)}><option>Budget</option><option>Medium</option><option>Luxury</option></select></label>
      <label className="checkbox-label"><input type="checkbox" checked={values.showOnHomepage} onChange={(event) => change('showOnHomepage', event.target.checked)} />Feature on homepage</label>
    </div>}
  </form>;
}
