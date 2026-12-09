import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ImagePlus, Save, Settings, ShieldCheck } from 'lucide-react';
import Button from '../components/ui/Button';
import UserAvatar from '../components/ui/UserAvatar';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const { hash } = useLocation();
  const [values, setValues] = useState({
    name: user.name, mobile: user.mobile || '', avatarUrl: user.avatarUrl || '', bio: user.bio || '',
    travelStyle: user.preferences?.travelStyle || '', budget: user.preferences?.budget || '',
    interests: (user.preferences?.interests || []).join(', '),
  });
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  useEffect(() => {
    if (hash === '#edit') document.getElementById('edit')?.scrollIntoView({ block: 'start' });
  }, [hash]);

  function change(key, value) { setValues((current) => ({ ...current, [key]: value })); }
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setFeedback(null);
    try {
      const { name, mobile, avatarUrl, bio, travelStyle, budget, interests } = values;
      await updateProfile({ name, mobile, avatarUrl, bio, preferences: {
        travelStyle, budget, interests: interests.split(',').map((item) => item.trim()).filter(Boolean),
      } });
      setFeedback({ text: 'Profile saved.' });
    } catch (error) { setFeedback({ error: true, text: error.message }); }
    finally { setBusy(false); }
  }

  async function upload(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFeedback({ error: true, text: 'Select a JPEG, PNG, WebP or GIF up to 5 MB.' });
      return;
    }
    setUploading(true); setFeedback(null);
    try {
      const { url } = await authService.uploadAvatar(file);
      change('avatarUrl', url);
      setFeedback({ text: 'Image uploaded. Save your profile to apply it.' });
    } catch (error) { setFeedback({ error: true, text: error.message }); }
    finally { setUploading(false); }
  }
  return <div className="page profile-page account-page">
    <header className="account-page-header"><UserAvatar user={{ name: values.name, avatarUrl: /^https:\/\//i.test(values.avatarUrl) ? values.avatarUrl : '' }} size="large" />
      <div><h1>Your profile</h1><p>{user.email}</p></div>
      <Link className="button button--secondary" to="/settings"><Settings size={17} />Account Settings</Link>
      {user.role === 'admin' && <Link className="button button--secondary" to="/admin"><ShieldCheck size={17} />Admin Dashboard</Link>}
    </header>
    <form className="glass account-card" id="edit" onSubmit={submit}>
      <h2>Personal information</h2>
      <div className="editor-field-grid">
        <label><span>Full name</span><input required minLength={2} maxLength={80} autoComplete="name" value={values.name} onChange={(e) => change('name', e.target.value)} /></label>
        <label><span>Mobile (optional)</span><input type="tel" autoComplete="tel" maxLength={20} value={values.mobile} onChange={(e) => change('mobile', e.target.value)} /></label>
        <label><span>Profile image URL</span><input type="url" maxLength={2048} placeholder="https://" value={values.avatarUrl} onChange={(e) => change('avatarUrl', e.target.value)} /></label>
        <label><span><ImagePlus size={14} /> {uploading ? 'Uploading…' : 'Upload profile image'}</span>
          <input type="file" disabled={uploading} accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} /></label>
        <label className="editor-wide"><span>Biography</span><textarea maxLength={350} rows={3} value={values.bio} onChange={(e) => change('bio', e.target.value)} /></label>
      </div>
      <h2>Travel preferences</h2>
      <div className="editor-field-grid">
        <label><span>Travel style</span><select value={values.travelStyle} onChange={(event) => change('travelStyle', event.target.value)}>
          <option value="">No preference</option>{['Relaxed', 'Balanced', 'Fast-paced', 'Luxury', 'Budget-conscious'].map((style) => <option key={style}>{style}</option>)}
        </select></label>
        <label><span>Typical budget</span><select value={values.budget} onChange={(event) => change('budget', event.target.value)}>
          <option value="">No preference</option><option>Budget</option><option>Medium</option><option>Luxury</option>
        </select></label>
        <label className="editor-wide"><span>Travel interests (comma separated)</span><input maxLength={280} value={values.interests} onChange={(event) => change('interests', event.target.value)} /></label>
      </div>
      {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'form-error' : 'notice'}>{feedback.text}</p>}
      <Button type="submit" loading={busy} disabled={uploading}><Save size={17} />Save profile</Button>
    </form>
  </div>;
}
