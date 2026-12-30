import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { money } from '../../utils/stays';

const iso = date => date.toISOString().slice(0, 10);
function tomorrow(value) {
  const day = new Date(value);
  if (!Number.isFinite(day.getTime()) || day.getUTCFullYear() >= 9999) return '';
  day.setUTCDate(day.getUTCDate() + 1);
  return iso(day);
}

export default function BookingCard({ stay, booked, user }) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());
  const { pathname, search } = useLocation();
  const params = new URLSearchParams(search);
  const capacity = stay.maxGuests;
  const [start, setStart] = useState(params.get('checkIn') || today);
  const [end, setEnd] = useState(params.get('checkOut') || tomorrow(today));
  const [guests, setGuests] = useState(params.get('guests') || '1');
  const nights = (Date.parse(end) - Date.parse(start)) / 86400000;
  const unavailable = booked.some(range => range.checkIn.slice(0,10) < end && range.checkOut.slice(0,10) > start);
  const error = !start || !end || !Number.isFinite(nights) || start < today || nights < 1 || nights > 30 ?
    'Choose a stay of 1 to 30 nights starting today or later.' : unavailable ?
    'Those dates are already booked.' : !Number.isInteger(+guests) || +guests < 1 || +guests > capacity ?
    'Choose between 1 and ' + capacity + ' guests.' : '';
  const query = new URLSearchParams({ checkIn: start, checkOut: end, guests });
  return <aside className="panel self-start lg:sticky lg:top-24">
    <p className="mb-5 text-muted"><strong className="text-3xl text-ink">{money(stay.price)}</strong> / night</p>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <label className="field">Check-in<input type="date" min={today} value={start} onChange={e => {
        const value = e.target.value;
        setStart(value);
        if (value && value >= end) setEnd(tomorrow(value));
      }} /></label>
      <label className="field">Check-out<input type="date" min={tomorrow(start || today)} value={end} onChange={e => setEnd(e.target.value)} /></label>
    </div>
    <label className="field mt-4">Guests<input type="number" min="1" title={"Up to " + capacity + " guests"} max={capacity} value={guests} onChange={e => setGuests(e.target.value)} /></label>
    {error ? <p role="alert" className="my-5 text-sm text-red-700">{error}</p> :
      <div className="my-6 space-y-4" aria-live="polite">
        <p className="flex justify-between text-muted"><span>{money(stay.price)} × {nights} night{nights === 1 ? '' : 's'}</span>{money(stay.price*nights)}</p>
        <p className="flex justify-between border-t border-slate-200 pt-4 font-bold">Total <span>{money(stay.price*nights)}</span></p>
      </div>}
    {!error && (user ? <Link className="primary w-full" to={'/reserve/' + stay._id + '?' + query}>
      <CalendarDays size={18} /> Request booking</Link> :
      <Link className="primary w-full" to="/login" state={{ destination: pathname + '?' + query }}>Sign in to book</Link>)}
    <p className="mt-3 text-center text-sm text-forest">Pay online after host approval · Test mode</p>
    {booked.length > 0 && <details className="mt-4 text-sm"><summary className="cursor-pointer">Unavailable dates</summary>
      {booked.map(b => <p key={b.checkIn}>{b.checkIn.slice(0,10)} to {b.checkOut.slice(0,10)}</p>)}</details>}
  </aside>;
}
