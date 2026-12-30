import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import { ArrowLeft, UserRound, MapPin, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import useApi, { message } from '../hooks/useApi';
import api from '../api/axios';
import { endpoints } from '../api/endpoints';
import Status from '../components/common/Status';
import Dialog from '../components/common/Dialog';
import SaveButton from '../components/campground/SaveButton';
import Reviews from '../components/campground/Reviews';
import Gallery from '../components/campground/Gallery';
import Amenities from '../components/campground/Amenities';
import BookingCard from '../components/campground/BookingCard';
import { Rating } from '../components/campground/Card';
import { place } from '../utils/stays';

function Manage({ stay }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  async function archive() {
    setBusy(true);
    try {
      await api.delete(endpoints.campground(stay._id));
      toast.success('Listing removed');
      navigate('/campgrounds', { replace: true });
    } catch (err) { toast.error(message(err)); setBusy(false); setConfirm(false); }
  }
  return <aside className="panel space-y-4 self-start lg:sticky lg:top-24">
    <h2 className="text-xl">Your campground</h2>
    <Link className="primary w-full" to="edit"><Pencil size={16} /> Edit campground</Link>
    <button className="w-full text-sm font-semibold text-red-700" onClick={() => setConfirm(true)}>Remove listing</button>
    {confirm && <Dialog title="Remove this listing?" close={() => !busy && setConfirm(false)}>
      <p>Guests will no longer find this stay. Your photos, reviews and booking history will be preserved.</p>
      <div className="mt-6 flex justify-end gap-3"><button className="outline-btn" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
        <button className="primary bg-red-700" disabled={busy} onClick={archive}>Remove listing</button></div>
    </Dialog>}
  </aside>;
}

function StayMap({ geometry }) {
  const [lng, lat] = geometry?.coordinates || [];
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const bounds = [lng-.04,lat-.025,lng+.04,lat+.025].join(',');
  return <section><h2>Location</h2>
    <iframe title="Campground map" loading="lazy" className="mt-5 h-80 w-full rounded-2xl border-0"
      src={'https://www.openstreetmap.org/export/embed.html?bbox=' + bounds + '&layer=mapnik&marker=' + lat + ',' + lng} />
  </section>;
}

export default function Details() {
  const { id } = useParams();
  const { state, hash } = useLocation();
  const user = useSelector(s => s.auth.user);
  const result = useApi(endpoints.campground(id));
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (hash === '#reviews' && result.data) document.getElementById('reviews')?.scrollIntoView();
  }, [hash, result.data]);
  if (!result.data) return <div className="wrap"><Status {...result} /></div>;
  const { campground: stay, bookedRanges } = result.data;
  const owner = user && user.id === stay.author?._id;
  const description = stay.description || '';
  return <div className="wrap max-w-[1260px] py-6">
    <Link className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-forest" to={state?.results?.startsWith('/campgrounds?') ? state.results : '/campgrounds'}><ArrowLeft size={16} /> All stays</Link>
    <Gallery stay={stay} />
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(350px,35%)] lg:gap-12">
      <div className="contents lg:block lg:min-w-0 lg:space-y-9">
        <section>
          <p className="mb-2 font-semibold text-forest">{stay.category || 'Campground'}</p>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{stay.title}</h1>
            <SaveButton id={id} />
          </div>
          <p className="mt-3 flex items-center gap-1 text-muted"><MapPin size={17} />{place(stay)}</p>
          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm">
            <a href="#reviews"><Rating stay={stay} /></a>
            <span>Up to {stay.maxGuests} guests</span>
            {stay.checkInTime && <span>Check-in {stay.checkInTime}</span>}
            {stay.checkOutTime && <span>Check-out {stay.checkOutTime}</span>}
          </div>
          <div className="mt-6 flex items-center gap-3 border-y border-slate-200 py-5 font-semibold">
            <UserRound className="rounded-full bg-green-50 p-2 text-forest" size={44} />
            Hosted by {stay.author?.username || 'a CampWise host'}
          </div>
        </section>
        <div className="order-2 min-w-0 space-y-9">
        <section><h2>About this place</h2>
          <p className="mt-4 leading-7 whitespace-pre-line text-slate-700">{!expanded && description.length > 400 ? description.slice(0,400) + '…' : description}</p>
          {description.length > 400 && <button onClick={() => setExpanded(!expanded)} className="mt-2 font-semibold text-forest underline">{expanded ? 'Show less' : 'Show more'}</button>}
        </section>
        {!!stay.amenities.length && <section><h2 className="mb-5">Amenities</h2><Amenities items={stay.amenities} /></section>}
        <StayMap geometry={stay.geometry} />
        <Reviews stay={stay} user={user} hasCompletedStay={result.data.hasCompletedStay} reload={result.reload} />
        </div>
      </div>
      {owner ? <Manage stay={stay} /> : <BookingCard key={id} stay={stay} booked={bookedRanges} user={user} />}
    </div>
  </div>;
}
