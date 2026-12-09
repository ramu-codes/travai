import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router';
import { Compass, LockKeyhole, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import UserAvatar from '../components/ui/UserAvatar';
import Button from '../components/ui/Button';

export default function Settings() {
  const { user, logout, changePassword } = useAuth();
  const { preference, setPreference } = useTheme();
  const { startTour, demo } = useOutletContext();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (['#appearance', '#help'].includes(hash)) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  async function submit(event) {
    event.preventDefault();
    if (values.newPassword !== values.confirm) { setFeedback({ error: true, text: 'The new passwords do not match.' }); return; }
    setBusy(true); setFeedback(null);
    try {
      await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      setValues({ currentPassword: '', newPassword: '', confirm: '' });
      setFeedback({ text: 'Password changed. Other sessions will need to sign in again.' });
    } catch (error) { setFeedback({ error: true, text: error.message }); }
    finally { setBusy(false); }
  }

  return <div className="page profile-page account-page">
    <header className="account-page-header"><UserAvatar user={user} size="large" /><div><h1>Account Settings</h1><p>{user.email}</p></div></header>
    <section className="glass account-card" id="appearance"><h2>Appearance</h2>
      <fieldset><legend className="sr-only">Choose a theme</legend><div className="appearance-options">
        {[['system', Monitor, 'System'], ['light', Sun, 'Light'], ['dark', Moon, 'Dark']].map(([key, Icon, label]) =>
          <label className="appearance-option" key={key}><input type="radio" name="theme" value={key} checked={preference === key}
            onChange={() => setPreference(key)} /><Icon size={18} />{label}</label>)}
      </div></fieldset>
    </section>
    <form className="glass account-card" onSubmit={submit}>
      <h2><LockKeyhole size={20} /> Change password</h2>
      <div className="editor-field-grid">
        {Object.entries({ currentPassword: 'Current password', newPassword: 'New password', confirm: 'Confirm new password' }).map(([key, label]) =>
          <label key={key}><span>{label}</span><input type="password" required autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
            minLength={key === 'currentPassword' ? undefined : 8} maxLength={72} value={values[key]} onChange={(event) => setValues({ ...values, [key]: event.target.value })} /></label>)}
      </div>
      {feedback && <p role={feedback.error ? 'alert' : 'status'} className={feedback.error ? 'form-error' : 'notice'}>{feedback.text}</p>}
      <Button type="submit" loading={busy}>Change password</Button>
    </form>
    <section className="glass account-card" id="help"><h2>Help &amp; onboarding</h2>
      <div className="experience-actions">
        {startTour && <button className="button button--secondary" onClick={startTour}><Compass size={17} />Start Product Tour</button>}
        {demo && <Link className="button button--secondary" to="/admin/demo">Explore Admin Demo</Link>}
        <Link className="text-button" to="/about">About TravAI</Link>
      </div>
    </section>
    <section className="glass account-card"><h2>Session</h2><button className="text-button danger-button" onClick={() => { logout(); navigate('/'); }}><LogOut size={17} /> Log out</button></section>
  </div>;
}
