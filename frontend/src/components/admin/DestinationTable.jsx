import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import ContentImage from '../ui/ContentImage';
import Pagination from '../ui/Pagination';
import { ExperienceDialog } from '../layout/ProductExperience';

export default function DestinationTable({ places, busy, demo, onEdit, onDelete, onPublish }) {
  const [filters, setFilters] = useState({ search: '', status: '', state: '', sort: 'name' });
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState(null);
  const states = [...new Set(places.map(({ state }) => state).filter(Boolean))].sort();
  const matching = places.filter((place) => [place.name, place.state, place.city, ...(place.categories || [])].join(' ').toLowerCase().includes(filters.search.trim().toLowerCase()) &&
    (!filters.status || place.status === filters.status) && (!filters.state || place.state === filters.state))
    .sort((a, b) => filters.sort === 'updated' ?
      (b.updatedAt || '').localeCompare(a.updatedAt || '') || a.name.localeCompare(b.name) : a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(matching.length / 10));
  const current = Math.min(pages, page);
  function apply(event) { setFilters({ ...filters, [event.target.name]: event.target.value }); setPage(1); }
  return <section className="cms-section">
    <div className="admin-panel__heading cms-section-heading">
      <div><h1>Destination Management</h1><p>{matching.length} {demo ? 'sample destinations' : 'destinations'}</p></div>
      <button className="button" onClick={() => onEdit({})}><Plus size={18} />Add Destination</button>
    </div>
    <div className="cms-panel">
      <div className="destination-toolbar">
        <label><span>Search destinations</span><input type="search" name="search" value={filters.search} onChange={apply} placeholder="Name, state or category" /></label>
        <label><span>State</span><select name="state" value={filters.state} onChange={apply}><option value="">All states</option>{states.map((state) => <option key={state}>{state}</option>)}</select></label>
        <label><span>Status</span><select name="status" value={filters.status} onChange={apply}><option value="">All statuses</option><option>Published</option><option>Draft</option></select></label>
        <label><span>Sort by</span><select name="sort" value={filters.sort} onChange={apply}><option value="name">Name</option><option value="updated">Recently updated</option></select></label>
      </div>
      {busy && !places.length ? <p role="status">Loading destinations…</p> : !matching.length ? <p role="status">No destinations match these filters.</p> :
        <div className="admin-table-wrap" tabIndex={0} aria-label="Destination table">
          <table className="admin-table cms-table">
            <thead><tr><th>Destination</th><th>Category</th><th>Status</th><th>Featured</th><th>Updated</th><th>Actions</th></tr></thead>
            <tbody>{matching.slice((current - 1) * 10, current * 10).map((place) => <tr key={place._id}>
              <td><div className="cms-table-item"><div className="editor-thumbnail"><ContentImage src={place.images?.[0] || place.gallery?.[0]} alt="" /></div><div><strong>{place.name}</strong><small>{place.state}</small></div></div></td>
              <td>{place.categories?.[0] || place.category || '—'}</td>
              <td><button className={`status-pill status-pill--${(place.status || 'Draft').toLowerCase()}`} title="Change publication status" onClick={() => onPublish(place)}>{place.status || 'Draft'}</button></td>
              <td>{place.showOnHomepage ? 'Yes' : '—'}</td><td>{place.updatedAt ? new Date(place.updatedAt).toLocaleDateString() : '—'}</td>
              <td><div className="table-actions">
                <button className="icon-button" onClick={() => onEdit(place)} aria-label={`Edit ${place.name}`} title="Edit"><Pencil size={16} /></button>
                <button className="icon-button" onClick={() => setPreview(place)} aria-label={`Preview ${place.name}`} title="Preview"><Eye size={16} /></button>
                <button className="icon-button danger-button" onClick={() => onDelete(place)} aria-label={`Delete ${place.name}`} title="Delete"><Trash2 size={16} /></button>
              </div></td>
            </tr>)}</tbody>
          </table>
        </div>}
      <Pagination page={current} pages={pages} onChange={setPage} label="Destination table pages" scrollTarget=".cms-section-heading" />
    </div>
    {preview && <ExperienceDialog label="Destination preview" onClose={() => setPreview(null)}>
      <h2>{preview.name}</h2><p>{preview.state} · {preview.status || 'Draft'}</p>
      {preview.images?.[0] && <div className="destination-preview-image"><ContentImage src={preview.images[0]} alt="" /></div>}
      <p>{preview.description}</p>
      <div className="experience-actions">
        {!demo && preview.status === 'Published' && preview.slug && <Link className="button" to={`/destinations/${encodeURIComponent(preview.slug)}`}>View public page</Link>}
        <button className="button button--secondary" onClick={() => setPreview(null)}>Close preview</button>
      </div>
    </ExperienceDialog>}
  </section>;
}
