import SaveButton from './SaveButton';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Star } from 'lucide-react';
import { money, place } from '../../utils/stays';

import { lazy, Suspense } from 'react';
import { photo, fallback } from '../../utils/stays';
const Photos = lazy(() => import('./Photos'));

export function Rating({ stay }) {
  return <span className="inline-flex items-center gap-1 text-sm font-semibold">
    <Star size={15} className="fill-amber-400 text-amber-400" />
    {stay.reviewCount ? <>{Number(stay.avgRating).toFixed(1)} <span className="font-medium text-muted">({stay.reviewCount})</span></> : 'New'}
  </span>;
}

export default function Card({ stay }) {
  const [params] = useSearchParams();
  const guests = params.get('guests');
  const to = '/campgrounds/' + stay._id + (guests ? '?guests=' + encodeURIComponent(guests) : '');
  const state = { results: '/campgrounds?' + params };
  return <article className="stay-card">
    <div className="relative aspect-[1.45] overflow-hidden bg-slate-100">
      {stay.images?.length > 1 ? <Suspense fallback={<div className="size-full animate-pulse bg-slate-100" />}>
        <Photos stay={stay} to={to} state={state} />
      </Suspense> : <Link to={to} state={state}><img className="cover" src={photo(stay.images?.[0]?.url)} onError={fallback} alt={stay.title} loading="lazy" /></Link>}
      <SaveButton compact id={stay._id} />
      <div className="pointer-events-none absolute right-3 bottom-3 z-10 flex rounded-lg bg-white px-2 py-1"><Rating stay={stay} /></div>
    </div>
    <div className="p-4">
      <div className="mb-1 text-xs font-semibold text-forest">{stay.category || 'Campground'}</div>
      <Link to={to} state={state} className="line-clamp-2 text-lg font-bold tracking-tight hover:underline">{stay.title}</Link>
      <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin size={15} /><span className="truncate">{place(stay)}</span></p>
      <p className="mt-4 text-sm text-muted"><strong className="text-lg text-ink">{money(stay.price)}</strong> / night</p>
    </div>
  </article>;
}

export function Grid({ stays }) {
  return <div className="stay-grid">{stays.map(stay => <Card key={stay._id} stay={stay} />)}</div>;
}
