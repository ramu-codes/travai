import { useEffect, useRef, useState } from 'react';
import { Bold, Heading2, Italic, List } from 'lucide-react';
import Pagination from '../ui/Pagination';
import ContentImage from '../ui/ContentImage';
import ArticleContent from './ArticleContent';

const empty = { title: '', slug: '', author: '', img: '', category: '', readTime: '', excerpt: '', content: '', place: '', tags: '', status: 'Draft' };
const labels = { title: 'Title', slug: 'Slug (optional)', author: 'Author', img: 'Cover image URL', category: 'Category', readTime: 'Reading time', tags: 'Tags (comma separated)' };
const categories = ['Budget', 'Couples', 'Culture', 'Food', 'Adventure', 'Seasonal', 'Spiritual', 'Guides', 'Solo'];

export default function AdminBlogs({ places, onChange, service: adminService }) {
  const [blogs, setBlogs] = useState(null);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [preview, setPreview] = useState(false);
  const contentRef = useRef(null);
  const rows = (blogs || []).filter((blog) => [blog.title, blog.author, blog.category].join(' ').toLowerCase().includes(search.toLowerCase()) && (!status || blog.status === status));
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const currentPage = Math.min(page, pages);

  useEffect(() => {
    let active = true;
    adminService.blogs().then((data) => { if (active) setBlogs(data); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [adminService]);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function select(blog) {
    setPreview(false);
    setEditing(blog?._id || null);
    setForm(blog ? {
      ...Object.fromEntries(Object.keys(empty).map((key) => [key, blog[key] ?? empty[key]])),
      tags: (blog.tags || []).join(', '),
    } : empty);
  }

  async function mutate(action, feedback) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(feedback);
      select(null);
      setBlogs(await adminService.blogs());
      await onChange();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    const payload = { ...form, tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean) };
    if (!payload.slug.trim()) delete payload.slug;
    mutate(() => editing ? adminService.updateBlog(editing, payload) : adminService.createBlog(payload), 'Article saved.');
  }

  function format(before, after = '') {
    const field = contentRef.current;
    const { selectionStart, selectionEnd } = field;
    const selected = form.content.slice(selectionStart, selectionEnd);
    const content = form.content.slice(0, selectionStart) + before + selected + after + form.content.slice(selectionEnd);
    if (content.length > 80000) return;
    setForm({ ...form, content });
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(selectionStart + before.length, selectionEnd + before.length);
    });
  }

  return <>
    {error && <p className="form-error" role="alert">{error}</p>}
    {message && <p className="notice" role="status">{message}</p>}
    <section className="admin-workspace">
      <div className="glass admin-panel">
        <h2>Articles</h2>
        <div className="form-grid">
          <label><span>Search articles</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label>
          <label><span>Publication status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All articles</option><option>Draft</option><option>Published</option>
          </select></label>
        </div>
        {blogs ? <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr><th>Article</th><th>Author</th><th>Category</th><th>Status</th><th>Updated</th><th>Actions</th></tr></thead>
          <tbody>{rows.slice((currentPage - 1) * 10, currentPage * 10).map((blog) => <tr key={blog._id}>
            <td><div className="cms-table-item"><div className="editor-thumbnail"><ContentImage src={blog.img} alt="" /></div><strong>{blog.title}</strong></div></td>
            <td>{blog.author || '—'}</td><td>{blog.category || '—'}</td><td>{blog.status}</td><td>{blog.updatedAt ? new Date(blog.updatedAt).toLocaleDateString() : '—'}</td><td>
            <button className="text-button" disabled={busy} onClick={() => select(blog)}>Edit</button>{' '}
            <button className="text-button" disabled={busy} onClick={() => { select(blog); setPreview(true); requestAnimationFrame(() => contentRef.current?.closest('form')?.scrollIntoView({ block: 'start' })); }}>Preview</button>{' '}
            <button className="text-button danger-button" disabled={busy} onClick={() => {
              if (window.confirm(`Delete “${blog.title}” permanently?`)) mutate(() => adminService.deleteBlog(blog._id), 'Article deleted.');
            }}>Delete</button>
          </td></tr>)}</tbody>
        </table></div> : !error && <p>Loading articles…</p>}
        <Pagination page={currentPage} pages={pages} onChange={setPage} label="Article table pages" scrollTarget=".cms-workspace" />
      </div>
      <form className="glass admin-panel admin-editor" onSubmit={save}>
        <h2>{editing ? 'Edit article' : 'New article'}</h2>
        <button className="button button--secondary" type="button" onClick={() => setPreview(!preview)} aria-expanded={preview}>{preview ? 'Hide preview' : 'Preview article'}</button>
        {preview && <article className="admin-panel">
          <h3>{form.title || 'Untitled article'}</h3>
          {/^https:\/\//i.test(form.img) && <img className="admin-preview" src={form.img} alt="Draft cover preview" referrerPolicy="no-referrer" />}
          <p>{form.excerpt}</p>
          <ArticleContent content={form.content} />
        </article>}
        <div className="form-grid">
          {Object.entries(labels).map(([key, label]) => <label key={key}><span>{label}</span>
            <input name={key} value={form[key]} onChange={change} required={key === 'title'} pattern={key === 'slug' ? '[a-z0-9]+(?:\\-[a-z0-9]+)*' : undefined} list={key === 'category' ? 'article-categories' : undefined} />
          </label>)}
          <datalist id="article-categories">{categories.map((entry) => <option key={entry} value={entry} />)}</datalist>
          <label><span>Destination</span><select name="place" value={form.place} onChange={change}>
            <option value="">None</option>{places.map((place) => <option key={place._id} value={place._id}>{place.name}</option>)}
          </select></label>
          <label><span>Status</span><select name="status" value={form.status} onChange={change}><option>Draft</option><option>Published</option></select></label>
        </div>
        <label><span>Excerpt</span><textarea name="excerpt" rows={2} maxLength={1000} value={form.excerpt} onChange={change} /></label>
        <div className="article-toolbar experience-actions" aria-label="Article formatting">
          {[[Heading2, 'Heading', '\n## ', '\n'], [Bold, 'Bold', '**', '**'], [Italic, 'Italic', '*', '*'], [List, 'List item', '\n- ', '\n']].map(([Icon, label, before, after]) =>
            <button key={label} className="icon-button" type="button" aria-label={label} title={label} onClick={() => format(before, after)}><Icon size={17} /></button>)}
        </div>
        <label><span>Article content</span><textarea ref={contentRef} name="content" rows={10} maxLength={80000} value={form.content} onChange={change} /></label>
        <div className="table-actions"><button className="button" disabled={busy} type="submit">Save article</button>
          {editing && <button type="button" className="text-button" disabled={busy} onClick={() => select(null)}>Cancel</button>}</div>
      </form>
    </section>
  </>;
}
