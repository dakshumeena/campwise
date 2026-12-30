import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronDown, Heart, LogOut, UserRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { submitAccount } from '../../redux/slices/authSlice';

export default function AccountMenu() {
  const { user, status } = useSelector(state => state.auth);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const menu = useRef(null);

  useEffect(() => {
    function outside(event) {
      if (menu.current && !menu.current.contains(event.target)) menu.current.open = false;
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);

  async function logout() {
    setBusy(true);
    try {
      await dispatch(submitAccount('logout'));
      navigate('/', { replace: true });
      toast.success('Signed out');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (status !== 'ready') return null;
  if (!user) return (
    <div className="flex items-center gap-2 text-xs font-semibold sm:gap-6 sm:text-sm">
      <Link to="/login">Sign in</Link>
      <Link to="/register" className="rounded-full bg-forest px-3 py-2.5 text-white">Register</Link>
    </div>
  );

  return (
    <details ref={menu} className="relative text-sm" onKeyDown={event => {
      if (event.key === 'Escape') {
        menu.current.open = false;
        menu.current.querySelector('summary').focus();
      }
    }}>
      <summary className="flex cursor-pointer list-none items-center gap-2 font-semibold">
        <span className="grid size-10 place-items-center rounded-full bg-forest text-white">{user.username[0].toUpperCase()}</span>
        <span className="hidden max-w-32 truncate sm:block">{user.username}</span><ChevronDown size={16} />
      </summary>
      <div className="absolute right-0 z-10 mt-3 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
        <Link to="/profile" onClick={() => { menu.current.open = false; }} className="flex gap-3 rounded-lg p-3 hover:bg-mist">
          <UserRound size={17} /> My profile
        </Link>
        <Link to="/wishlist" onClick={() => { menu.current.open = false; }} className="flex gap-3 rounded-lg p-3 hover:bg-mist">
          <Heart size={17} /> My wishlist
        </Link>
        <Link to="/dashboard" onClick={() => { menu.current.open = false; }} className="block rounded-lg p-3 hover:bg-mist">My dashboard</Link>
        <Link to="/host" onClick={() => { menu.current.open = false; }} className="block rounded-lg p-3 hover:bg-mist">Host dashboard</Link>
        <button onClick={logout} disabled={busy} className="flex w-full gap-3 rounded-lg p-3 hover:bg-mist">
          <LogOut size={17} /> {busy ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    </details>
  );
}
