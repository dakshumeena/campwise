import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, Heart, LayoutGrid, LogOut, Star, TentTree, UserRound, Inbox, ChartColumn, ReceiptText, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { submitAccount } from '../../redux/slices/authSlice';

const links = [
  ['/dashboard', 'Overview', LayoutGrid], ['/profile', 'My profile', UserRound],
  ['/dashboard/bookings', 'My bookings', CalendarDays], ['/wishlist', 'My wishlist', Heart],
  ['/dashboard/reviews', 'My reviews', Star], ['/dashboard/campgrounds', 'My campgrounds', TentTree],
  ['/dashboard/payments', 'Payment history', ReceiptText], ['/host/earnings', 'Host earnings', Wallet],
  ['/host', 'Host overview', ChartColumn], ['/host/requests', 'Booking requests', Inbox],
];

export default function Layout() {
  const user = useSelector(s => s.auth.user);
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  async function logout() {
    setBusy(true);
    try {
      await dispatch(submitAccount('logout'));
      navigate('/', { replace: true });
      toast.success('Signed out');
    } catch (err) { toast.error(err.message); setBusy(false); }
  }
  return <div className="wrap grid gap-7 pt-8 lg:grid-cols-[235px_minmax(0,1fr)]">
    <aside className="min-w-0 self-start rounded-2xl border border-slate-200 bg-white p-3 lg:sticky lg:top-24">
      <div className="mb-3 hidden items-center gap-3 border-b border-slate-100 p-3 pb-5 lg:flex">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-green-50 font-bold text-forest">{user.username[0].toUpperCase()}</span>
        <strong className="truncate">{user.fullName || user.username}</strong>
      </div>
      <nav aria-label="Dashboard" className="grid grid-cols-2 gap-1 text-sm font-semibold sm:grid-cols-3 lg:grid-cols-1">
        {links.map(([url,label,Icon]) => <NavLink key={url} to={url} end
          className="flex items-center gap-2 rounded-xl px-2 py-3 hover:bg-mist aria-[current=page]:bg-green-50 aria-[current=page]:text-forest lg:px-3">
          <Icon size={17} className="shrink-0" />{label}</NavLink>)}
        <button disabled={busy} onClick={logout} className="flex items-center gap-2 px-3 py-3 text-red-700"><LogOut size={17} />Sign out</button>
      </nav>
    </aside>
    <div className="min-w-0"><Outlet /></div>
  </div>;
}
