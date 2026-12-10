import { useEffect, useRef, useState } from 'react';
import { Briefcase, Compass, LogOut, Monitor, Pencil, Settings, ShieldCheck, UserRound } from 'lucide-react';
import { Link } from 'react-router';
import { useId } from 'react';
import UserAvatar from '../ui/UserAvatar';

export default function AccountMenu({ user, onNavigate, onLogout, startTour, beforeNavigate }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const container = useRef(null);
  const trigger = useRef(null);
  const links = useRef(null);
  function close(restore = false) {
    setOpen(false);
    if (restore) trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    function outside(event) { if (!container.current?.contains(event.target)) setOpen(false); }
    const dismiss = () => setOpen(false);
    document.addEventListener('pointerdown', outside);
    window.addEventListener('travai:close-popovers', dismiss);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('travai:close-popovers', dismiss);
    };
  }, [open]);
  function keyboard(event) {
    if (event.key === 'Escape' && open) { event.stopPropagation(); close(true); return; }
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    if (!open) setOpen(true);
    requestAnimationFrame(() => {
      const items = [...(links.current?.querySelectorAll('a,button') || [])];
      if (!items.length) return;
      const index = items.indexOf(document.activeElement);
      items[index < 0 ? (direction === 1 ? 0 : items.length - 1) : (index + direction + items.length) % items.length].focus();
    });
  }
  function follow(event) {
    if (beforeNavigate && !beforeNavigate()) { event?.preventDefault(); return; }
    close(); onNavigate();
  }
  return <div className="account-menu" ref={container} onKeyDown={keyboard} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  }}>
    <button ref={trigger} className="avatar-trigger" aria-label="Account options" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}>
      <UserAvatar user={user} />
    </button>
    {open && <div id={menuId} className="account-options" ref={links}>
      <div className="account-summary"><UserAvatar user={user} /><strong>{user.name}</strong><small>{user.email}</small><span className="account-badge">{user.role === 'admin' ? 'Administrator' : 'Traveller'}</span></div>
      <Link to="/profile" onClick={follow}><UserRound /> My Profile</Link>
      <Link to="/profile#edit" onClick={follow}><Pencil /> Edit Profile</Link>
      <Link to="/trips" onClick={follow}><Briefcase /> My Trips</Link>
      <Link to="/settings" onClick={follow}><Settings /> Account Settings</Link>
      <Link to="/settings#appearance" onClick={follow}><Monitor /> Appearance</Link>
      <Link to="/settings#help" onClick={follow}><Compass /> Help &amp; Product Tour</Link>
      {startTour && <button onClick={() => { follow(); startTour(); }}><Compass /> Start Product Tour</button>}
      {user.role === 'admin' && <Link to="/admin" onClick={follow}><ShieldCheck /> Admin Dashboard</Link>}
      <button className="danger-button" onClick={() => { close(); onLogout(); }}><LogOut /> Log out</button>
    </div>}
  </div>;
}
