import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LocateFixed, Search, SlidersHorizontal, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Grid } from '../components/campground/Card';
import Filters from '../components/campground/Filters';
import Status from '../components/common/Status';
import { endpoints } from '../api/endpoints';
import useApi from '../hooks/useApi';

const filterKeys = ['amenities', 'category', 'minRating', 'guests', 'minPrice', 'maxPrice'];
const labels = { minPrice: 'From ₹', maxPrice: 'Up to ₹', guests: 'Guests ', minRating: 'Stars ≥ ' };

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [draft, setDraft] = useState(q);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const result = useApi(endpoints.campgrounds + '?' + params);
  const { data } = result;
  const filters = [...params].filter(([key]) => filterKeys.includes(key));

  useEffect(() => { setDraft(q); }, [q]);
  useEffect(() => {
    if (draft === q) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (draft) next.set('q', draft); else next.delete('q');
      next.delete('page');
      setParams(next, { replace: true });
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, q, params, setParams]);

  function update(change) {
    const next = new URLSearchParams(params);
    next.delete('page');
    change(next);
    setParams(next);
  }
  function page(n) {
    update(next => next.set('page', n));
    window.scrollTo(0, 0);
  }
  function nearby() {
    if (params.has('lat')) return update(next => ['lat','lng','radius','sort'].forEach(k => next.delete(k)));
    if (!navigator.geolocation) return toast.error('Location is unavailable in this browser.');
    setLocating(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setLocating(false);
      update(next => {
        next.set('lat', coords.latitude.toFixed(3));
        next.set('lng', coords.longitude.toFixed(3));
        next.set('sort', 'nearest');
      });
    }, () => { setLocating(false); toast.error('Allow location access or search by destination.'); }, { timeout: 10000 });
  }

  return <div className="wrap py-8">
    <div className="flex flex-wrap gap-3">
      <label className="flex w-full items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 lg:w-auto lg:flex-1">
        <Search size={19} className="text-muted" />
        <input className="min-w-0 flex-1" type="search" aria-label="Search stays" placeholder="Search by stay, city or state"
          maxLength={150} value={draft} onChange={e => setDraft(e.target.value)} />
      </label>
      <button className="outline-btn" onClick={() => setOpen(true)}><SlidersHorizontal size={17} /> Filters {filters.length || ''}</button>
      <button className="outline-btn" disabled={locating} onClick={nearby}><LocateFixed size={17} />
        {locating ? 'Locating…' : params.has('lat') ? 'Remove nearby' : 'Near me'}</button>
      <select aria-label="Sort stays" className="outline-btn" value={params.get('sort') || 'newest'}
        onChange={e => update(next => next.set('sort', e.target.value))}>
        <option value="newest">Recently added</option><option value="rating">Highest rated</option>
        <option value="priceAsc">Price low to high</option><option value="priceDesc">Price high to low</option>
        {params.has('lat') && <option value="nearest">Nearest first</option>}
      </select>
    </div>
    <div className="mt-4 flex flex-wrap gap-2">
      {filters.map(([key,value]) => <button key={key+value} className="chip" onClick={() => update(next => next.delete(key,value))}>
        {labels[key]}{value}<X size={14} /></button>)}
      {params.size > 0 && <button className="ml-auto text-sm font-semibold text-forest underline" onClick={() => { setDraft(''); setParams({}); }}>Clear all</button>}
    </div>
    {open && <Filters params={params} close={() => setOpen(false)} apply={values => {
      update(next => { filterKeys.forEach(key => next.delete(key)); values.forEach((v,k) => next.append(k,v)); });
      setOpen(false);
    }} />}
    {!data ? <Status {...result} /> : <>
      <h1 className="my-6 text-2xl font-bold tracking-tight" aria-live="polite">{data.total} {data.total === 1 ? 'stay' : 'stays'} available</h1>
      {data.campgrounds.length ? <Grid stays={data.campgrounds} /> :
        <div className="py-16 text-center"><h2>No stays found</h2><p className="mt-3 text-muted">Try another destination or clear your filters.</p></div>}
      {data.totalPages > 1 && <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Results pages">
        <button className="outline-btn" aria-label="Previous page" disabled={data.page <= 1} onClick={() => page(data.page-1)}><ChevronLeft /></button>
        <span>{data.page} / {data.totalPages}</span>
        <button className="outline-btn" aria-label="Next page" disabled={data.page >= data.totalPages} onClick={() => page(data.page+1)}><ChevronRight /></button>
      </nav>}
    </>}
  </div>;
}
