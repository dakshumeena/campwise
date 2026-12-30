import { CalendarDays, UsersRound } from 'lucide-react';
import { money, photo, fallback } from '../../utils/stays';

const colors = {
  AWAITING_PAYMENT: 'bg-blue-100 text-blue-900',
  EXPIRED: 'bg-gray-100 text-gray-700',
  PENDING: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  CANCELLED: 'bg-gray-100 text-gray-700',
};

export const dateLabel = value => new Date(value).toLocaleDateString('en-IN', {
  timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric',
});

export function paymentLabel(row) {
  const labels = {
    REQUESTED: 'Refund requested', RETRY: 'Refund awaiting retry', PROCESSING: 'Refund processing',
    FAILED: 'Refund failed · Contact support', REFUNDED: 'Fully refunded',
  };
  return labels[row.refundStatus] || (row.status === 'CONFIRMED' ? 'Test payment received' : 'Refund needs review');
}

export function Badge({ status }) {
  return <span className={'inline-flex rounded-full px-3 py-1.5 text-xs font-bold ' + colors[status]}>{status.replace('_', ' ')}</span>;
}

export function Summary({ booking, user }) {
  const stay = booking.campground;
  return <section className="panel space-y-6">
    {booking.status && <div className="flex flex-wrap items-center justify-between gap-3">
      <div><p className="text-sm text-muted">Booking reference</p><strong className="text-sm">{booking.bookingReference}</strong></div>
      <Badge status={booking.status} />
    </div>}
    <div className="flex flex-wrap items-center gap-5">
      <img className="h-28 w-full rounded-xl object-cover sm:w-40" alt="" src={photo(stay?.images?.[0]?.url)} onError={fallback} />
      <div className="min-w-0 flex-1"><h2 className="text-xl">{stay?.title || 'Unavailable stay'}</h2><p className="mt-2 text-muted">{stay?.location}</p></div>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      {['checkIn','checkOut'].map((key,i) => <div className="rounded-xl bg-mist p-4" key={key}>
        <span className="flex items-center gap-2 text-sm font-semibold text-forest"><CalendarDays size={17} />{i ? 'Check-out' : 'Check-in'}</span>
        <p className="mt-2 font-semibold">{dateLabel(booking[key])}</p>
        <p className="text-sm text-muted">{stay?.[key+'Time']}</p>
      </div>)}
    </div>
    <p className="flex items-center gap-2"><UsersRound size={18} />{booking.guests} guest{booking.guests === 1 ? '' : 's'} · {booking.nights} night{booking.nights === 1 ? '' : 's'}</p>
    {user && <div className="space-y-1 border-t border-slate-200 pt-5">
      <h3 className="text-lg font-bold">Guest contact</h3><p>{user.fullName || user.username}</p><p>{user.email}</p><p>{user.phone}</p>
    </div>}
  </section>;
}

export function Price({ booking, children }) {
  return <aside className="panel space-y-5 self-start">
    <h2 className="text-xl">Price details</h2>
    {booking.pricePerNight != null && <p className="flex justify-between text-muted"><span>Per night</span>{money(booking.pricePerNight)}</p>}
    <p className="flex justify-between text-muted"><span>Nights</span>{booking.nights}</p>
    <p className="flex justify-between border-t border-slate-200 pt-4 text-xl font-bold">Total <span>{booking.totalPrice != null ? money(booking.totalPrice) : 'Unavailable'}</span></p>
    {booking.paidAt && <p className="text-sm font-semibold text-forest">
      {paymentLabel(booking)}
    </p>}
    {booking.status === 'EXPIRED' && <p>Your payment window expired. Request these dates again if available.</p>}
    {booking.status === 'CONFIRMED' && !booking.paidAt && <p>Pay at property · Existing reservation</p>}
    {children}
  </aside>;
}
