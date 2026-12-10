import { BookOpen, Briefcase, Compass, House, Info, MapPin, Menu, Moon, Plane, Settings, ShieldCheck, Sparkles, Sun, UserRound, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import AccountMenu from './AccountMenu';
import UserAvatar from '../ui/UserAvatar';
import NavigationDrawer from '../ui/NavigationDrawer';
import SpotlightSearch from '../search/SpotlightSearch';

const publicLinks = [
  ['/', 'Home', House], ['/explore', 'Explore Destinations', MapPin], ['/blogs', 'Travel Journal', BookOpen],
  ['/planner', 'AI Planner', Sparkles], ['/about', 'About', Info],
];

export default function Navbar({ startTour, demo }) {
  const [open, setOpen] = useState(false);
  const { preference, setPreference } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const close = () => setOpen(false);

  useEffect(() => {
    const desktop = matchMedia('(min-width: 1101px)');
    function resize(event) { if (event.matches) setOpen(false); }
    desktop.addEventListener('change', resize);
    return () => desktop.removeEventListener('change', resize);
  }, []);

  function cycleTheme() {
    const order = ['system', 'light', 'dark'];
    setPreference(order[(order.indexOf(preference) + 1) % order.length]);
  }

  function signOut() { logout(); close(); navigate('/'); }

  return <header className="site-header">
    <nav className="navbar" aria-label="Primary navigation" data-tour="navigation">
      <Link className="brand" to="/"><Plane aria-hidden="true" /><span>Trav<strong>AI</strong></span></Link>
      <div className="nav-links desktop-links">
        {publicLinks.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{to === '/explore' ? 'Explore' : label}</NavLink>)}
        {demo && <NavLink className="admin-demo-link" to="/admin/demo" data-tour="admin-demo-link"><ShieldCheck size={16} /> Admin Demo</NavLink>}
        {isAdmin && <NavLink to="/admin" end><ShieldCheck size={16} /> Admin</NavLink>}
      </div>
      <div className="nav-actions">
        <SpotlightSearch />
        <button className="theme-button desktop-account-control" onClick={cycleTheme} aria-label={`Theme preference: ${preference}. Activate to change.`}>{preference === 'dark' ? <Moon /> : <Sun />}<span>{preference}</span></button>
        {user ? <AccountMenu user={user} onNavigate={close} onLogout={signOut} startTour={startTour} /> : <Link className="avatar-trigger" to="/login" aria-label="Log in"><UserAvatar /></Link>}
        {!user && <Link className="button button--small desktop-account-control" to="/register">Sign up</Link>}
        <button type="button" className="icon-button mobile-nav-trigger" aria-expanded={open} onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={21} /></button>
      </div>
    </nav>
    {open && <NavigationDrawer label="TravAI" onClose={close}>
      <nav className="drawer-links" aria-label="Mobile navigation">
        {publicLinks.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === '/'} onClick={close}><Icon />{label}</NavLink>)}
        {user && <NavLink to="/trips" onClick={close}><Briefcase />My Trips</NavLink>}
      </nav>
      <div className="drawer-links drawer-account">
        {user ? <>
          <div className="drawer-identity"><UserAvatar user={user} /><div><strong>{user.name}</strong><small>{isAdmin ? 'Administrator' : 'Traveller'}</small></div></div>
          {isAdmin && <NavLink to="/admin" end onClick={close}><ShieldCheck />Admin Dashboard</NavLink>}
          <NavLink to="/profile" onClick={close}><UserRound />My Profile</NavLink>
          <NavLink to="/settings" onClick={close}><Settings />Account Settings</NavLink>
        </> : <><Link to="/login" onClick={close}><UserRound />Log in</Link><Link to="/register" onClick={close}><Settings />Create account</Link></>}
        <button onClick={cycleTheme}><Sun />Appearance <small>{preference}</small></button>
        {startTour && <button onClick={() => { close(); startTour(); }}><Compass />Product Tour</button>}
        {demo && <NavLink to="/admin/demo" data-tour="admin-demo-link" onClick={close}><ShieldCheck />Admin Demo</NavLink>}
        {user && <button className="danger-button" onClick={signOut}><LogOut />Log out</button>}
      </div>
    </NavigationDrawer>}
  </header>;
}
