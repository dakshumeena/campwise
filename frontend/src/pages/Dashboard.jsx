import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowUpRight, Star } from 'lucide-react';
import useApi from '../hooks/useApi';
import { endpoints } from '../api/endpoints';
import Status from '../components/common/Status';
import Bookings from '../components/dashboard/Bookings';
import { photo, fallback, money } from '../utils/stays';

const sections = {
  bookings: ['My bookings', endpoints.bookings, '/dashboard/bookings'],
  payments: ['Payment history', endpoints.dashboard + '/payments', '/dashboard/payments'],
  wishlist: ['My wishlist', endpoints.wishlist, '/wishlist'],
  reviews: ['My reviews', endpoints.dashboard + '/reviews', '/dashboard/reviews'],
  campgrounds: ['My campgrounds', endpoints.dashboard + '/campgrounds', '/dashboard/campgrounds'],
};

export default function Dashboard({ section }) {
  const user = useSelector(state => state.auth.user);
  const result = useApi(section ? sections[section][1] : endpoints.dashboard);
  const { data } = result;
  return <>
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{section ? sections[section][0] : 'Welcome, ' + (user.fullName || user.username)}</h1>
      {section === 'campgrounds' && <Link className="primary" to="/campgrounds/new">Add campground</Link>}
    </div>
    {!data ? <Status {...result} /> : !section ? <>
      <div className="grid gap-4 sm:grid-cols-2">
        {Object.entries(sections).map(([key,[label,,path]]) => <Link className="panel transition hover:border-forest" to={path} key={key}>
          <span className="flex justify-between font-semibold text-muted">{label}<ArrowUpRight size={18} /></span>
          <strong className="mt-3 block text-3xl text-forest">{data[key]}</strong>
        </Link>)}
      </div>
      <Link to="/campgrounds" className="primary mt-7">Explore stays</Link>
    </> : section === 'bookings' ? <Bookings rows={data} reload={result.reload} /> :
      <div className="space-y-4">
        {!data.length && <p className="panel">No {section} yet.</p>}
        {section === 'reviews' ? data.map(review => <article className="panel" key={review._id}>
          <h2 className="text-lg">{review.campground?.title || 'Former listing'}</h2>
          <p className="mt-2 flex items-center gap-1"><Star size={16} className="fill-amber-400 text-amber-400" />{review.rating} / 5</p>
          <p className="my-4">{review.body}</p>
          {review.campground && review.campground.isActive !== false &&
            <Link className="font-semibold text-forest underline" to={'/campgrounds/' + review.campground._id + '#reviews'}>Manage review</Link>}
        </article>) : data.map(stay => <article className="panel flex flex-wrap items-center gap-4" key={stay._id}>
          <img alt="" src={photo(stay.images?.[0]?.url,300)} onError={fallback} className="h-24 w-32 rounded-xl object-cover" />
          <div className="mr-auto"><h2 className="text-lg">{stay.title}</h2><p className="text-muted">{stay.location}</p>
            <strong>{money(stay.price)} / night</strong></div>
          <Link className="outline-btn" to={'/campgrounds/' + stay._id}>Manage</Link>
          <Link className="primary" to={'/campgrounds/' + stay._id + '/edit'}>Edit</Link>
        </article>)}
      </div>}
  </>;
}
