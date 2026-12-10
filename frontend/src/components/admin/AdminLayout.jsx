import { ChevronLeft, ChevronRight, Menu, Plane, RefreshCw, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import NavigationDrawer from '../ui/NavigationDrawer';
import AccountMenu from '../layout/AccountMenu';
import { useAuth } from '../../context/AuthContext';

const groups = [
  ['', ['overview']],
  ['Content', ['destinations', 'states', 'blogs']],
  ['Management', ['users', 'settings', 'system']],
];

export default function AdminLayout({ sections, selected, onSection, children, user, demo, onRefresh, onReset, onTour, busy, beforeLeave }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();
  useEffect(() => {
    const desktop = matchMedia('(min-width: 881px)');
    function resize(event) { if (event.matches) setDrawer(false); }
    desktop.addEventListener('change', resize);
    return () => desktop.removeEventListener('change', resize);
  }, []);

  const title = sections.find(([key]) => key === selected)?.[2] || 'Overview';
  function select(key) { if (onSection(key) !== false) setDrawer(false); }
  function sidebar(mobile) {
    return <nav className="admin-sidebar-nav" aria-label="Admin sections">
      {groups.map(([group, ids]) => <div className="admin-nav-group" key={group || 'overview'}>
        {group && <span className="admin-nav-label">{group}</span>}
        {sections.filter(([key]) => ids.includes(key)).map(([key, Icon, label]) => <button key={key} type="button"
          className={selected === key ? 'is-active' : ''} aria-current={selected === key ? 'page' : undefined}
          aria-label={label} title={label} data-tour={mobile ? undefined : `admin-${key}`} onClick={() => select(key)}>
          <Icon size={19} /> <span>{label}</span>
        </button>)}
      </div>)}
      <Link to="/" title="Return to Website" onClick={(event) => { if (!beforeLeave()) event.preventDefault(); }}>
        <Plane size={18} /><span>Return to Website</span>
      </Link>
    </nav>;
  }
  return <div className={`cms-layout ${collapsed ? 'cms-collapsed' : ''}`}>
    <aside className="cms-sidebar">
      <div className="cms-brand"><strong>TravAI Admin</strong>
        <button type="button" className="icon-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button></div>
      {sidebar(false)}
    </aside>
    <div className="cms-body">
      <header className="cms-header">
        <button type="button" className="icon-button cms-drawer-trigger" aria-label="Open admin navigation" aria-expanded={drawer} onClick={() => setDrawer(true)}><Menu size={19} /></button>
        <nav aria-label="Breadcrumb" data-tour={`admin-current-${selected}`}><span>{demo ? 'Admin Demo' : 'Admin'}</span><span aria-hidden="true"> / </span><strong aria-current="page">{title}</strong></nav>
        <div className="cms-actions">
          {onTour && <button type="button" className="text-button" onClick={() => { if (beforeLeave()) onTour(); }}>Admin Tour</button>}
          <button type="button" className="icon-button" title="Refresh dashboard" aria-label="Refresh dashboard" disabled={busy} onClick={onRefresh}><RefreshCw size={17} /></button>
          {!demo && <AccountMenu user={user} onNavigate={() => {}} onLogout={() => { if (beforeLeave()) { logout(); navigate('/'); } }} beforeNavigate={beforeLeave} />}
        </div>
      </header>
      <main className="cms-workspace">{demo && <div className="demo-mode-banner"><div><ShieldCheck /><span><strong>You are exploring TravAI in Demo Mode.</strong><small>Changes are simulated and do not affect production data.</small></span></div><div><Link className="text-button" to="/">Return to TravAI</Link><button className="text-button" type="button" onClick={onReset}><RotateCcw size={16} />Reset Demo</button><Link className="button button--small" to="/">Exit Demo</Link></div></div>}{children}</main>
    </div>
    {drawer && <NavigationDrawer label="TravAI Admin" onClose={() => setDrawer(false)}>{sidebar(true)}</NavigationDrawer>}
  </div>;
}
