import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import DestinationCard from '../components/destinations/DestinationCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../components/ui/StatusState';
import { destinationService } from '../services/destinationService';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/ui/Pagination';

const filterNames = ['search', 'state', 'category', 'budget', 'sort'];

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const filters = Object.fromEntries(filterNames.map((key) => [key, params.get(key) || '']));
  const page = Number(params.get('page')) || 1;
  const [result, setResult] = useState({});
  const [options, setOptions] = useState({});
  const [optionsError, setOptionsError] = useState('');
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    destinationService.filters(controller.signal)
      .then((data) => { if (!controller.signal.aborted) { setOptions(data); setOptionsError(''); } })
      .catch((error) => { if (!controller.signal.aborted) setOptionsError(error.message); });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    const controller = new AbortController();
    const values = new URLSearchParams(query);
    const fields = Object.fromEntries(filterNames.map((key) => [key, values.get(key) || '']));
    destinationService.list({ ...fields, page, limit: 12 }, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setResult({ query, retry, data }); })
      .catch((error) => { if (!controller.signal.aborted) setResult({ query, retry, error: error.message }); });
    return () => controller.abort();
  }, [query, page, retry]);

  function update(values, nextPage = 1) {
    setDraft(null);
    setParams(Object.fromEntries(Object.entries({ ...filters, ...values, page: nextPage > 1 ? nextPage : '' })
      .filter(([, value]) => value)));
  }

  function favourite(item) {
    const path = `/destinations/${item.slug}`;
    navigate(user ? path : '/login', { state: user ? { favouriteRequested: true } : { from: path, message: 'Sign in to save destinations.' } });
  }

  const pending = result.query !== query || result.retry !== retry;
  return <div className="page">
    <div className="page-heading"><p className="eyebrow">Destination discovery</p><h1>Explore India, your way.</h1></div>
    <form className="journal-filters" onSubmit={(event) => { event.preventDefault(); update({ search: (draft ?? filters.search).trim() }); }}>
      <label><span>Search destinations</span><input type="search" maxLength={80} value={draft ?? filters.search} onChange={(event) => setDraft(event.target.value)} /></label>
      <button className="button" type="submit">Search</button>
      <button className="button button--secondary" type="button" onClick={() => update(Object.fromEntries(filterNames.map((key) => [key, ''])))}>Clear filters</button>
    </form>
    <div data-tour="destination-filters" className="journal-filters destination-filters">
      {[['state', 'State', options.state], ['category', 'Experience', options.categories], ['budget', 'Budget', options.budgetTier], ['sort', 'Sort by', ['name', 'state']]].map(([key, label, entries]) =>
        <label key={key}><span>{label}</span><select value={filters[key]} onChange={(event) => update({ [key]: event.target.value })}>
          <option value="">{key === 'sort' ? 'Featured' : 'Any'}</option>
          {[...new Set([...(entries || []), filters[key]].filter(Boolean))].map((entry) =>
            <option key={entry} value={entry}>{key === 'sort' ? `${entry[0].toUpperCase()}${entry.slice(1)}` : entry}</option>)}
        </select></label>)}
    </div>
    {optionsError && !result.error && <ErrorState message="Some filter options could not be loaded." onRetry={() => setRetry((value) => value + 1)} />}
    {pending ? <LoadingSkeleton count={6} /> : result.error ?
      <ErrorState message={result.error} onRetry={() => setRetry((value) => value + 1)} /> : <>
        <p role="status">{result.data.pagination.total} destinations found</p>
        {result.data.items.length ? <div className="card-grid card-grid--three">
          {result.data.items.map((item) => <DestinationCard key={item._id} destination={item} onFavourite={favourite} />)}
        </div> : <EmptyState title="No destinations match" message="Clear one or more filters and try again." />}
        <Pagination page={page} pages={result.data.pagination.pages} onChange={(nextPage) => update({}, nextPage)} label="Destination pages" scrollTarget=".page-heading" />
      </>}
  </div>;
}
