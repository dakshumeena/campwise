import { Link, useSearchParams } from 'react-router-dom';
import { Plus, TentTree } from 'lucide-react';
import useApi from '../hooks/useApi';
import { endpoints } from '../api/endpoints';
import Status from '../components/common/Status';
import Bookings from '../components/dashboard/Bookings';
import { money } from '../utils/stays';

export default function Host({ requests = false }) {
  const [params, setParams] = useSearchParams();
  const filter = requests ? params.get('status') || '' : '';
  const result = useApi(endpoints.host + (filter ? '?status=' + encodeURIComponent(filter) : ''));
  const { data } = result;
  return <>
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-bold tracking-tight">{requests ? 'Booking requests' : 'Host overview'}</h1>
      <Link className="primary" to="/campgrounds/new"><Plus size={16} /> Add campground</Link>
    </div>
    {!data ? <Status {...result} /> : <>
      {!requests && <>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
          {[
            ['Active campgrounds', data.stats.campgrounds, '/dashboard/campgrounds'],
            ['All requests', data.stats.requests, '/host/requests'],
            ['Pending approval', data.stats.pending, '/host/requests?status=PENDING'],
            ['Awaiting payment', data.stats.awaitingPayment, '/host/requests?status=AWAITING_PAYMENT'],
            ['Confirmed bookings', data.stats.confirmed, '/host/requests?status=CONFIRMED'],
            ['Confirmed booking value', money(data.stats.value), '/host/requests?status=CONFIRMED'],
          ].map(([label,value,path]) => <Link key={label} to={path} className="panel hover:border-forest last:bg-forest last:text-white">
            <p className="text-sm font-medium">{label}</p><strong className="mt-2 block text-3xl">{value}</strong>
          </Link>)}
        </div>
        <Link className="primary my-6 mr-3" to="/host/earnings">View earnings</Link>
        <Link className="outline-btn my-6" to="/dashboard/campgrounds"><TentTree size={18} /> Manage campgrounds</Link>
      </>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        {requests ? <label className="flex items-center gap-3 text-sm font-semibold">Status
          <select className="outline-btn" value={filter} onChange={e => setParams(e.target.value ? { status: e.target.value } : {})}>
            <option value="">All requests</option>
            {['Pending','Awaiting payment','Expired','Confirmed','Rejected','Cancelled'].map(label => <option key={label} value={label.toUpperCase().replace(' ', '_')}>{label}</option>)}
          </select></label> : <><h2 className="text-xl">Recent requests</h2>
            <Link to="/host/requests" className="text-sm font-semibold text-forest underline">View all</Link></>}
      </div>
      <Bookings host rows={requests ? data.requests : data.requests.slice(0,3)} reload={result.reload} />
    </>}
  </>;
}
