import { useEffect, useState } from 'react';

const empty = { name: '', tagline: '', description: '', img: '', status: 'Draft' };

export default function AdminStates({ service, onChange }) {
  const [states, setStates] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(empty);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    service.states().then((data) => { if (active) setStates(data); })
      .catch((error) => { if (active) setFeedback({ error: true, text: error.message }); });
    return () => { active = false; };
  }, [service]);
  function pick(entry) {
    setSelected(entry);
    setForm(Object.fromEntries(Object.entries(empty).map(([key, value]) => [key, entry?.[key] ?? value])));
  }
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await service.saveState(selected?._id, form);
      setStates(await service.states());
      setFeedback({ text: 'State saved.' });
      pick(null);
      await onChange();
    } catch (error) { setFeedback({ error: true, text: error.message }); }
    finally { setBusy(false); }
  }
  return <section className="admin-workspace">
    <div className="glass admin-panel"><h2>States</h2>
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
      {states ? <div className="admin-table-wrap"><table className="admin-table">
        <thead><tr><th>State</th><th>Status</th><th>Destinations</th><th>Actions</th></tr></thead>
        <tbody>{states.map((entry) => <tr key={entry._id}><td>{entry.name}</td><td>{entry.status}</td><td>{entry.places}</td>
          <td><button className="text-button" onClick={() => pick(entry)}>Edit {entry.name}</button></td></tr>)}</tbody>
      </table></div> : !feedback && <p>Loading states…</p>}
    </div>
    <form className="glass admin-panel stack-form" onSubmit={save}>
      <h2>{selected ? 'Edit state' : 'Add state'}</h2>
      {Object.entries({ name: 'Name', tagline: 'Tagline', description: 'Description', img: 'Image URL' }).map(([key, label]) => <label key={key}>
        <span>{label}</span><input required={key === 'name'} readOnly={key === 'name' && Boolean(selected)}
          type={key === 'img' ? 'url' : 'text'} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
      </label>)}
      <label><span>Status</span><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}><option>Draft</option><option>Published</option></select></label>
      <div className="experience-actions"><button className="button" disabled={busy}>Save state</button>
        {selected && <button className="text-button" type="button" onClick={() => pick(null)}>Cancel</button>}</div>
    </form>
  </section>;
}
