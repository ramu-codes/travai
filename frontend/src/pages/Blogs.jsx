import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import BlogCard from '../components/blogs/BlogCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StatusState';
import { blogService } from '../services/blogService';
import Pagination from '../components/ui/Pagination';

export default function Blogs() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const page = Number(params.get('page')) || 1;
  const key = JSON.stringify([search, category, page]);
  const [result, setResult] = useState({});
  const [categories, setCategories] = useState([]);
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(null);
  const pending = result.key !== key || result.retry !== retry;

  useEffect(() => {
    if (draft === null || draft.trim() === search) return undefined;
    const timer = window.setTimeout(() => apply(draft, category), 350);
    return () => window.clearTimeout(timer);
  // `apply` intentionally reflects the current URL filter values.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(() => {
    const controller = new AbortController();
    blogService.list({ search, category, page, limit: 9 }, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      setCategories(data.categories);
      setResult({ key, retry, data });
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ key, retry, error: error.message });
    });
    return () => controller.abort();
  }, [search, category, page, key, retry]);

  function apply(nextSearch, nextCategory, nextPage = 1) {
    setDraft(null);
    setParams(Object.fromEntries(Object.entries({
      search: nextSearch.trim(), category: nextCategory, page: nextPage > 1 ? nextPage : '',
    }).filter(([, value]) => value)));
  }

  return <div className="page journal">
    <div className="page-heading"><h1>Travel Journal</h1><p>Travel stories and guides from across India.</p></div>
    <form data-tour="journal-filters" className="journal-filters" onSubmit={(event) => { event.preventDefault(); apply(draft ?? search, category); }}>
      <label><span>Search articles</span><input type="search" maxLength={80} value={draft ?? search} onChange={(event) => setDraft(event.target.value)} /></label>
      <label><span>Category</span><select value={category} onChange={(event) => apply(draft ?? search, event.target.value)}>
        <option value="">All categories</option>
        {[...new Set([...categories, category].filter(Boolean))].map((entry) => <option key={entry}>{entry}</option>)}
      </select></label>
      <button className="button" type="submit">Search</button>
      {(search || category) && <button className="button button--secondary" type="button" onClick={() => apply('', '')}>Reset</button>}
    </form>
    {pending ? <LoadingSkeleton count={6} label="Loading articles" /> : result.error ?
      <ErrorState message={result.error} onRetry={() => setRetry((value) => value + 1)} /> : <>
        {result.data.items.length ? <div className="card-grid card-grid--three">
          {result.data.items.map((blog) => <BlogCard key={blog._id} blog={blog} />)}
        </div> : <EmptyState title="No articles found" message="Try another search or category." />}
        <Pagination page={page} pages={result.data.pagination.pages} onChange={(nextPage) => apply(search, category, nextPage)} label="Article pages" scrollTarget=".page-heading" />
      </>}
  </div>;
}
