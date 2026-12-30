import { Link } from 'react-router-dom';
import { Download, RefreshCw } from 'lucide-react';
import useApi from '../hooks/useApi';
import Status from '../components/common/Status';
import { paymentLabel } from '../components/booking/Summary';
import { money } from '../utils/stays';

const date = value => new Date(value).toLocaleDateString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
});

export default function Transactions({ host = false }) {
  const result = useApi(host ? '/host/earnings' : '/dashboard/payments');
  if (!result.data) return <Status {...result} />;
  const rows = host ? result.data.rows : result.data;
  const totals = result.data.totals;

  return <section className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold tracking-tight">{host ? 'Host earnings' : 'Payment history'}</h1>
      <button className="outline-btn" onClick={result.reload}><RefreshCw size={16} /> Refresh</button>
    </div>
    <p className="text-sm text-muted">Razorpay test mode · No money has moved.</p>
    {host && <>
      <div className="grid gap-4 sm:grid-cols-2">
        {[['Net earnings', totals.net], ['Gross payments', totals.gross], ['Refunded', totals.refunded],
          ['Refunds outstanding', totals.outstanding]].map(([label, amount]) =>
          <div key={label} className="panel first:bg-forest first:text-white">
            <span className="text-sm font-semibold">{label}</span>
            <strong className="mt-2 block text-2xl">{money(amount)}</strong>
          </div>)}
      </div>
      <p className="text-sm text-muted">Net earnings include paid, confirmed stays before fees and taxes. Cancelled and expired stays are excluded.</p>
    </>}
    <h2 className="text-xl">Transactions ({rows.length})</h2>
    {!rows.length && <p className="panel">Captured payments will appear here.</p>}
    {rows.map(row => <article className="panel flex flex-wrap items-center justify-between gap-4" key={row._id}>
      <div className="min-w-0 space-y-2 break-words">
        <p className="text-sm text-muted">{date(row.paidAt)} · {row.bookingReference}</p>
        <Link className="text-lg font-bold hover:underline" state={{ host }} to={'/bookings/' + row._id}>
          {row.stayTitle || row.campground?.title || 'Campground stay'}
        </Link>
        {row.razorpayPaymentId && <p className="text-sm text-muted">Payment {row.razorpayPaymentId}</p>}
        <p className="text-sm font-semibold text-forest">{paymentLabel(row)}{row.refundedAt && ' · ' + date(row.refundedAt)}</p>
        {row.refundId && <p className="text-sm text-muted">Refund {row.refundId}</p>}
      </div>
      <div className="space-y-3 sm:text-right">
        <strong className="block text-xl">{money(row.totalPrice)}</strong>
        {!host && <a className="outline-btn" href={'/api/bookings/' + row._id + '/invoice'} download>
          <Download size={16} /> Invoice PDF
        </a>}
      </div>
    </article>)}
  </section>;
}
