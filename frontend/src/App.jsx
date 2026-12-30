import { lazy, Suspense, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import AuthDialog from './components/auth/AuthDialog';
import ProtectedRoute from './components/auth/ProtectedRoute';
import Shell from './components/layout/Shell';
import Explore from './pages/Explore';
import Wishlist from './pages/Wishlist';
import Profile from './pages/Profile';
import Home from './pages/Home';
import { restoreSession } from './redux/slices/authSlice';
import useApi from './hooks/useApi';
import { endpoints } from './api/endpoints';

const Host = lazy(() => import('./pages/Host'));
const BecomeHost = lazy(() => import('./pages/BecomeHost'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Layout = lazy(() => import('./components/dashboard/Layout'));
const Reservation = lazy(() => import('./pages/Reservation'));
const Details = lazy(() => import('./pages/Details'));
const ListingForm = lazy(() => import('./pages/ListingForm'));

export default function App() {
  const dispatch = useDispatch();
  const { status, user } = useSelector(state => state.auth);
  const { pathname, state } = useLocation();
  const destination = /^\/(profile|wishlist|campgrounds|reserve|bookings|dashboard|host)([/?]|$)/.test(state?.destination) ? state.destination : '/';
  const feed = useApi(endpoints.home);

  useEffect(() => { dispatch(restoreSession()); }, [dispatch]);
  useEffect(() => { if (pathname === '/' && feed.data) feed.reload(); }, [pathname]);

  return <Shell destinations={feed.data?.destinations}>
    {status === 'error' ? (
      <div className="py-24 text-center">
        <p className="mb-4">Unable to load your session.</p>
        <button className="primary" onClick={() => dispatch(restoreSession())}>Try again</button>
      </div>
    ) : status !== 'ready' ? <p className="p-12" role="status">Loading CampWise...</p> : (
      <Suspense fallback={<p className="p-10">Loading stay...</p>}><Routes>
        <Route path="/become-a-host" element={<BecomeHost />} />
        <Route path="/campgrounds/:id" element={<Details />} />
        <Route path="/campgrounds" element={<Explore />} />
        <Route path="/" element={<Home feed={feed} />} />
        {['login', 'register'].map(mode => (
          <Route key={mode} path={'/' + mode} element={user ? <Navigate to={destination} replace /> : (
            <><Home feed={feed} /><AuthDialog key={mode} mode={mode} destination={destination} /></>
          )} />
        ))}
        <Route element={<ProtectedRoute />}>
          <Route path="/reserve/:id" element={<Reservation key={pathname} />} />
          <Route path="/bookings/:bookingId" element={<Reservation key={pathname} />} />
          <Route path="/campgrounds/new" element={<ListingForm key="new" />} />
          <Route path="/campgrounds/:id/edit" element={<ListingForm key={pathname} />} />
          <Route element={<Layout />}>
            <Route path="/dashboard/payments" element={<Transactions />} />
            <Route path="/host/earnings" element={<Transactions host />} />
            <Route path="/host" element={<Host />} />
            <Route path="/host/requests" element={<Host requests />} />
            <Route path="/dashboard" element={<Dashboard />} />
            {['bookings', 'reviews', 'campgrounds'].map(section =>
              <Route key={section} path={'/dashboard/' + section} element={<Dashboard section={section} />} />)}
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/profile" element={<Profile key={user?.id} />} />
          </Route>
        </Route>
        <Route path="*" element={<Link to="/" className="block p-12 text-center text-forest underline">Page unavailable. Return to CampWise</Link>} />
      </Routes></Suspense>
    )}
  </Shell>;
}
