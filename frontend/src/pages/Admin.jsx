/** Responsive administrator console for metrics, destination content and user roles. */
import { Activity, Database, MapPinned, Pencil, ShieldCheck, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { adminService as liveAdminService } from '../services/adminService';
import { useAuth } from '../context/AuthContext';
import AdminBlogs from '../components/blogs/AdminBlogs';
import ExperienceSettings from '../components/layout/ExperienceSettings';
import Pagination from '../components/ui/Pagination';
import UserAvatar from '../components/ui/UserAvatar';
import AdminLayout from '../components/admin/AdminLayout';
import DestinationEditor from '../components/admin/DestinationEditor';
import DestinationTable from '../components/admin/DestinationTable';
import { ExperienceDialog, GuidedTour } from '../components/layout/ProductExperience';
import AdminStates from '../components/layout/AdminStates';

const sections = [
  ['overview', Activity, 'Overview', 'Review live catalogue counts and publication status.'],
  ['destinations', MapPinned, 'Destinations', 'Manage destination content, attractions, accommodation, transportation and videos.'],
  ['states', MapPinned, 'States', 'Manage the state records displayed on the homepage.'],
  ['blogs', Pencil, 'Articles', 'Write, preview and publish Travel Journal articles.'],
  ['users', Users, 'Users', 'Review account status and administer access.'],
  ['system', Database, 'System', 'Check API and catalogue availability.'],
  ['settings', ShieldCheck, 'Settings', 'Control onboarding and assistant features.'],
];

export default function Admin() {
  const { user } = useAuth();
  const { setSettings } = useOutletContext();
  const [tourIndex, setTourIndex] = useState(null);
  return <>
    <AdminWorkspace user={user} service={liveAdminService} onSettingsSaved={setSettings} onTour={() => setTourIndex(0)} tourSection={sections[tourIndex]?.[0]} />
    {tourIndex !== null && <GuidedTour steps={sections.map(([id, , title, copy]) => ['/admin', `[data-tour="admin-current-${id}"]`, title, copy])}
      index={tourIndex} setIndex={setTourIndex} onClose={() => setTourIndex(null)} onFinish={() => setTourIndex(null)} />}
  </>;
}

export function AdminWorkspace({ user, service: adminService, demo = false, onSettingsSaved, onTour, onReset, tourSection }) {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [places, setPlaces] = useState([]);
  const [users, setUsers] = useState([]);
  const [health, setHealth] = useState(null);
  const [editing, setEditing] = useState(null);
  const editorDirty = useRef(false);
  const [userRole, setUserRole] = useState('');
  const [userDetails, setUserDetails] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const [nextStats, nextPlaces, nextUsers, nextHealth] = await Promise.all([adminService.stats(), adminService.destinations(), adminService.users(), adminService.health()]);
      setStats(nextStats); setPlaces(nextPlaces); setUsers(nextUsers); setHealth(nextHealth);
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  }, [adminService]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (tourSection) { setEditing(null); setTab(tourSection); }
  }, [tourSection]);

  const matchingUsers = users.filter((entry) => `${entry.name} ${entry.email}`.toLowerCase().includes(userSearch.toLowerCase()) &&
    (!userStatus || (entry.accountStatus || 'active') === userStatus) && (!userRole || (entry.role || 'user') === userRole));
  const userPages = Math.max(1, Math.ceil(matchingUsers.length / 10));
  const currentUserPage = Math.min(userPage, userPages);

  function beforeLeave() {
    return !editorDirty.current || window.confirm('Discard unsaved destination changes?');
  }

  function selectSection(section) {
    if (!beforeLeave()) return false;
    setEditing(null);
    setTab(section);
  }

  function closeEditor(saved, dirty) {
    if (saved || !dirty || beforeLeave()) setEditing(null);
  }

  async function saveDestination(id, payload) {
    if (id) await adminService.updateDestination(id, payload);
    else await adminService.createDestination(payload);
    setEditing(null);
    setMessage(id ? 'Destination updated.' : 'Destination created.');
    await load();
  }

  async function togglePublish(place) {
    try { await adminService.updateDestination(place._id, { status: place.status === 'Published' ? 'Draft' : 'Published' }); setMessage(`${place.name} status updated.`); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function removePlace(place) {
    if (!window.confirm(`Delete ${place.name}? This cannot be undone.`)) return;
    try { await adminService.deleteDestination(place._id); setMessage(`${place.name} deleted.`); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function toggleRole(account) {
    const nextRole = account.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`${nextRole === 'admin' ? 'Make administrator' : 'Remove administrator access from'} ${account.name}?`)) return;
    try { await adminService.setRole(account._id, nextRole); setMessage(`${account.name}'s role was updated.`); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function toggleStatus(account) {
    const nextStatus = account.accountStatus === 'suspended' ? 'active' : 'suspended';
    if (!window.confirm(`${nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} ${account.name}?`)) return;
    try { await adminService.setAccountStatus(account._id, nextStatus); setMessage(`${account.name}'s account status was updated.`); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  async function removeUser(account) {
    if (!window.confirm(`Permanently delete ${account.name}'s account?`)) return;
    try { await adminService.deleteUser(account._id); await load(); }
    catch (requestError) { setError(requestError.message); }
  }

  return <AdminLayout sections={sections} selected={tab} onSection={selectSection} user={user} demo={demo}
    busy={busy} onRefresh={load} onReset={onReset} onTour={stats && !error ? onTour : undefined} beforeLeave={beforeLeave}>
    {tab === 'blogs' && <AdminBlogs places={places} onChange={load} service={adminService} />}
    {tab === 'states' && <AdminStates service={adminService} onChange={load} />}
    {error && <div className="form-error" role="alert">{error}</div>}{message && <div className="notice" role="status">{message}</div>}
    {busy && !stats ? <div className="page-loading">Loading admin data…</div> : null}

    {tab === 'settings' && <ExperienceSettings service={adminService} onSaved={onSettingsSaved} />}
    {tab === 'overview' && stats && <><div className="cms-section-heading"><h1>{demo ? "Sample overview" : "Admin Overview"}</h1></div><section className="admin-metrics" data-tour="admin-metrics">{[[Users, 'Users', stats.users], [Users, 'Active accounts', stats.activeUsers], [MapPinned, 'Destinations', stats.places], [ShieldCheck, 'Published', stats.publishedPlaces], [Pencil, 'Journal articles', stats.blogs], [Activity, 'Saved trips', stats.trips]].filter(([, , value]) => value != null).map(([Icon, label, value]) => <article className="glass admin-metric" key={label}><Icon /><span>{label}</span><strong>{value ?? 0}</strong></article>)}</section><section className="glass admin-panel"><h2>Content snapshot</h2><div className="admin-summary"><p><strong>{stats.publishedPlaces}</strong> published destinations</p><p><strong>{stats.draftPlaces}</strong> draft destinations</p><p><strong>{stats.blogs}</strong> blog entries</p><p><strong>{stats.states}</strong> state entries</p>{stats.categories != null && <p><strong>{stats.categories}</strong> destination categories</p>}</div></section><div className="cms-dashboard-lists"><section className="cms-panel"><h2>Recently updated destinations</h2><ul>{places.filter((entry) => entry.updatedAt).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5).map((entry) => <li key={entry._id}>{entry.name} <small>{new Date(entry.updatedAt).toLocaleDateString()}</small></li>)}</ul>{!places.some((entry) => entry.updatedAt) && <p>No dated updates available.</p>}</section><section className="cms-panel"><h2>Recent registrations</h2><ul>{users.filter((entry) => entry.createdAt).slice(0, 5).map((entry) => <li key={entry._id}>{entry.name} <small>{new Date(entry.createdAt).toLocaleDateString()}</small></li>)}</ul>{!users.some((entry) => entry.createdAt) && <p>No registrations available.</p>}</section></div></>}

    {tab === 'destinations' && (editing ? <DestinationEditor record={editing} service={adminService} demo={demo}
      dirtyRef={editorDirty} onSave={saveDestination} onClose={closeEditor} /> :
      <DestinationTable places={places} busy={busy} demo={demo} onEdit={(record) => { setMessage(''); setEditing(record); window.scrollTo(0, 0); }}
        onPublish={togglePublish} onDelete={removePlace} />)}

      {tab === 'users' && <section className="glass admin-panel"><div className="admin-panel__heading"><div><h2>User access</h2><p>{demo ? "Try changes on fictional accounts." : "Roles and suspensions apply on the next authenticated request."}</p></div></div><div className="form-grid"><label><span>Search users</span><input value={userSearch} onChange={(event) => { setUserSearch(event.target.value); setUserPage(1); }} /></label><label><span>Account status</span><select value={userStatus} onChange={(event) => { setUserStatus(event.target.value); setUserPage(1); }}><option value="">All accounts</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label><label><span>Role</span><select value={userRole} onChange={(event) => { setUserRole(event.target.value); setUserPage(1); }}><option value="">All roles</option><option value="user">Traveller</option><option value="admin">Administrator</option></select></label></div><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead><tbody>{matchingUsers.slice((currentUserPage - 1) * 10, currentUserPage * 10).map((account) => <tr key={account._id}><td><div className="cms-table-item"><UserAvatar user={account} size="small" /><div><button className="text-button user-details-trigger" onClick={() => setUserDetails(account)} aria-label={`View ${account.name}`}>{account.name}</button><small>{account.email}</small></div></div></td><td>{account.role === 'admin' ? 'Administrator' : 'Traveller'}</td><td><span className={`status-pill status-pill--${account.accountStatus || 'active'}`}>{account.accountStatus || 'active'}</span></td><td>{new Date(account.createdAt).toLocaleDateString()}</td><td>{account._id === (user.id || user._id) ? <span className="fine-print">Current account</span> : <div className="table-actions"><button className="text-button" onClick={() => toggleRole(account)}>{account.role === 'admin' ? 'Demote' : 'Promote'}</button><button className="text-button" onClick={() => toggleStatus(account)}>{account.accountStatus === 'suspended' ? 'Activate' : 'Suspend'}</button><button className="icon-button danger-button" onClick={() => removeUser(account)} aria-label={`Delete ${account.name}`}><Trash2 size={16} /></button></div>}</td></tr>)}</tbody></table></div><Pagination page={currentUserPage} pages={userPages} onChange={setUserPage} label="User table pages" scrollTarget=".cms-workspace" /></section>}

    {tab === 'system' && demo && <section className="glass admin-panel"><h2>Demo environment</h2><p>Sample data resets when you leave. Live AI usage is unavailable in this demo.</p></section>}
    {userDetails && <ExperienceDialog label="Account details" onClose={() => setUserDetails(null)}>
      <div className="cms-table-item"><UserAvatar user={userDetails} /><h2>{userDetails.name}</h2></div>
      <dl className="review-list">
        <div><dt>Email</dt><dd>{userDetails.email}</dd></div>
        <div><dt>Role</dt><dd>{userDetails.role === 'admin' ? 'Administrator' : 'Traveller'}</dd></div>
        <div><dt>Status</dt><dd>{userDetails.accountStatus || 'active'}</dd></div>
        <div><dt>Joined</dt><dd>{userDetails.createdAt ? new Date(userDetails.createdAt).toLocaleDateString() : 'Unavailable'}</dd></div>
      </dl>
      <button className="button button--secondary" onClick={() => setUserDetails(null)}>Close account details</button>
    </ExperienceDialog>}
    {tab === 'system' && !demo && <section className="admin-metrics"><article className="glass admin-panel"><Database /><h2>MongoDB content</h2><p>{places.length} destination records are available to the admin API.</p></article><article className="glass admin-panel"><Activity /><h2>Backend API</h2><p>{health?.status === 'ok' ? `Online · version ${health.version}` : 'Status unavailable'}</p></article><article className="glass admin-panel"><ShieldCheck /><h2>Access control</h2><p>Admin routes require a valid JWT and an administrator role.</p></article></section>}
  </AdminLayout>;
}
