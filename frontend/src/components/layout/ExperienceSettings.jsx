import { useEffect, useState } from 'react';

const labels = { welcome: 'Welcome modal', announcement: 'Announcement bar', tour: 'Product tour', demo: 'Public Admin Demo', assistant: 'Floating assistant' };

export default function ExperienceSettings({ service, onSaved }) {
  const [values, setValues] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    service.experience().then((data) => { if (active) setValues(data); })
      .catch((error) => { if (active) setFeedback({ error: true, text: error.message }); });
    return () => { active = false; };
  }, [service]);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const updated = await service.updateExperience(values);
      setValues(updated);
      onSaved?.(updated);
      setFeedback({ text: 'Settings saved.' });
    } catch (error) { setFeedback({ error: true, text: error.message }); }
    finally { setBusy(false); }
  }
  return <section className="glass admin-panel" data-tour="admin-settings">
    <h2>Product experience settings</h2>
    {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    {values ? <form className="stack-form" onSubmit={submit}>
      {Object.entries(labels).map(([key, label]) => <label className="checkbox-label" key={key}>
        <input type="checkbox" checked={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.checked })} />{label}
      </label>)}
      <label><span>Announcement introduction</span><input maxLength={80} value={values.message} onChange={(event) => setValues({ ...values, message: event.target.value })} /></label>
      <button className="button" disabled={busy}>Save experience settings</button>
    </form> : !feedback && <p role="status">Loading settings…</p>}
  </section>;
}
