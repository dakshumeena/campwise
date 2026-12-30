import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { changeWishlist } from '../../redux/slices/wishlistSlice';

export default function SaveButton({ id, compact = false }) {
  const user = useSelector(s => s.auth.user);
  const saved = useSelector(s => s.wishlist.ids.includes(id));
  const busy = useSelector(s => !!s.wishlist.pending[id]);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  async function toggle() {
    if (!user) return navigate('/login', { state: { destination: location.pathname + location.search } });
    const result = await dispatch(changeWishlist({ id, saved: !saved }));
    if (changeWishlist.fulfilled.match(result)) toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist');
    else if (result.payload) toast.error(result.payload);
  }
  return <button type="button" disabled={busy} onClick={toggle} aria-pressed={saved}
    aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
    className={compact ? 'absolute top-3 right-3 z-10 rounded-full bg-white/95 p-2.5 shadow-sm' : 'outline-btn shrink-0 self-start rounded-full whitespace-nowrap max-sm:p-3'}>
    <Heart size={19} className={saved ? 'fill-rose-600 text-rose-600' : 'text-slate-700'} />
    {!compact && <span className="hidden sm:inline">{saved ? 'Saved' : 'Save'}</span>}
  </button>;
}
