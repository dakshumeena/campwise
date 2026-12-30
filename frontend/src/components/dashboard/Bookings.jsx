import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Badge, dateLabel, paymentLabel } from '../booking/Summary';
import Dialog from '../common/Dialog';
import { money, photo, fallback } from '../../utils/stays';
import api from '../../api/axios';
import { endpoints } from '../../api/endpoints';
import { message } from '../../hooks/useApi';

const labels = { cancel: 'Cancel booking', approve: 'Approve', reject: 'Reject' };

export default function Bookings({ rows, reload, host = false }) {
  const [decision, setDecision] = useState(null);
  const [busy, setBusy] = useState(false);
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(new Date());

  async function confirm() {
    setBusy(true);
    try {
      await api.patch(endpoints.booking(decision.row._id) + '/' + decision.action);
      toast.success({ cancel: 'Booking cancelled', approve: 'Approved. Awaiting guest payment.', reject: 'Request rejected' }[decision.action]);
    } catch (err) { toast.error(message(err)); }
    finally { setBusy(false); setDecision(null); reload(); }
  }

  if (!rows.length) return <div className="panel text-center">
    <p className="py-6 text-muted">{host ? 'No matching requests.' : 'No bookings yet.'}</p>
    {!host && <Link className="primary" to="/campgrounds">Find a stay</Link>}
  </div>;

  return <div className="space-y-5">
    {rows.map(row => {
      const stay = row.campground;
      const upcoming = row.checkIn.slice(0,10) > today;
      const canDecide = host && row.status === 'PENDING';
      const canCancel = !host && upcoming && ['PENDING','AWAITING_PAYMENT','CONFIRMED'].includes(row.status);
      function actionButton(action) {
        return <button className={action === 'approve' ? 'primary' : 'outline-btn text-red-700'}
          onClick={() => setDecision({ row, action })}>{labels[action]}</button>;
      }
      return <article key={row._id} className="panel grid gap-5 xl:grid-cols-[160px_1fr]">
        <img className="h-40 w-full rounded-xl object-cover" alt="" src={photo(stay?.images?.[0]?.url,400)} onError={fallback} />
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg">{stay?.title || 'Unavailable stay'}</h2>
            <Badge status={row.status} /></div>
          <p className="text-xs text-muted">{row.bookingReference}</p>
          {host && <p className="font-semibold">{row.user?.fullName || row.user?.username || 'Former guest'}</p>}
          <p className="text-sm">{dateLabel(row.checkIn)} – {dateLabel(row.checkOut)} · {row.guests} guest{row.guests === 1 ? '' : 's'}</p>
          <div className="flex flex-wrap items-center gap-3">
            <strong className="mr-auto text-lg">{row.totalPrice == null ? 'Unavailable' : money(row.totalPrice)}</strong>
            {row.paidAt && <span className="text-sm text-forest">{paymentLabel(row)}</span>}
            <Link className={!host && row.status === 'AWAITING_PAYMENT' ? 'primary' : 'outline-btn'} to={'/bookings/' + row._id} state={{ host }}>{!host && row.status === 'AWAITING_PAYMENT' ? 'Pay now' : 'View details'}</Link>
            {canCancel && actionButton('cancel')}
            {canDecide && <>{stay?.isActive !== false && row.checkIn.slice(0,10) >= today && actionButton('approve')}{actionButton('reject')}</>}
          </div>
        </div>
      </article>;
    })}
    {decision && <Dialog title={labels[decision.action] + '?'} close={() => !busy && setDecision(null)}>
      <p>{decision.row.campground?.title} · {dateLabel(decision.row.checkIn)} – {dateLabel(decision.row.checkOut)}</p>
      {decision.row.paidAt && <p>We’ll request a full test refund of {money(decision.row.totalPrice)} through Razorpay.</p>}
      <div className="mt-6 flex justify-end gap-4">
        <button disabled={busy} onClick={() => setDecision(null)}>Go back</button>
        <button className="primary" disabled={busy} onClick={confirm}>{busy ? 'Saving...' : labels[decision.action]}</button>
      </div>
    </Dialog>}
  </div>;
}
