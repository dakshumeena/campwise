import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft, Clock3 } from 'lucide-react';
import toast from 'react-hot-toast';
import Payment from '../components/booking/Payment';
import { Summary, Price } from '../components/booking/Summary';
import Status from '../components/common/Status';
import api from '../api/axios';
import { endpoints } from '../api/endpoints';
import useApi, { message } from '../hooks/useApi';

export default function Reservation() {
  const { id, bookingId } = useParams();
  const { search, state } = useLocation();
  const user = useSelector(s => s.auth.user);
  const navigate = useNavigate();
  const result = useApi(id ? endpoints.quote(id) + search : endpoints.booking(bookingId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const booking = result.data;
  const submitted = state?.submitted && booking?.status === 'PENDING';
  const back = id ? '/campgrounds/' + id + search : state?.host ? '/host/requests' : '/dashboard/bookings';

  async function confirm() {
    setBusy(true);
    try {
      const { data } = await api.post(endpoints.request(id), {
        checkIn: booking.checkIn.slice(0,10), checkOut: booking.checkOut.slice(0,10),
        guests: booking.guests, expectedTotal: booking.totalPrice,
      });
      navigate('/bookings/' + data.data._id, { replace: true, state: { submitted: true } });
      toast.success('Booking request submitted');
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return <div className="wrap max-w-6xl py-9">
    <Link className="inline-flex items-center gap-2 text-sm font-semibold text-forest" to={back}>
      <ArrowLeft size={16} />{id ? 'Change dates or guests' : state?.host ? 'Booking requests' : 'My bookings'}
    </Link>
    {!booking ? <Status {...result} /> : <>
      <div className="my-8">
        {submitted && <Clock3 size={52} className="mb-4 rounded-full bg-amber-100 p-3 text-amber-700" />}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{id ? 'Review your reservation' : submitted ? 'Booking request submitted!' : 'Booking details'}</h1>
        {id && <p className="mt-3 text-muted">Check your dates and total before sending your request to the host.</p>}
        {booking.status === 'PENDING' && <p className="mt-3 text-muted">Waiting for host approval. Check My bookings for updates.</p>}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_350px]">
        <Summary booking={booking} user={id ? user : booking.user} />
        <Price booking={booking}>
          {id ? <>
            {error && <div role="alert" className="text-sm text-red-700">{error}
              <button className="ml-2 underline" onClick={() => { setError(''); result.reload(); }}>Refresh</button></div>}
            <button className="primary w-full" disabled={busy || !!error} onClick={confirm}>{busy ? 'Submitting...' : 'Confirm booking request'}</button>
            <p className="text-sm text-muted">After host approval, complete Razorpay test payment within 24 hours or by the end of check-in day (IST), whichever comes first.</p>
          </> : <div className="grid gap-3">
            {booking.status === 'AWAITING_PAYMENT' && <Payment key={booking._id} booking={booking} user={user} reload={result.reload} />}
            {booking.paidAt && user?.id === booking.user?._id &&
              <a className="primary" href={'/api/bookings/' + booking._id + '/invoice'} download>Download invoice</a>}
            <Link className="outline-btn" to={back}>{state?.host ? 'View requests' : 'View my bookings'}</Link>
            <Link className="outline-btn" to="/campgrounds">Continue exploring</Link>
          </div>}
        </Price>
      </div>
    </>}
  </div>;
}
