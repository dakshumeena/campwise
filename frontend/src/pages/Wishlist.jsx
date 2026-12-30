import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import useApi from '../hooks/useApi';
import { endpoints } from '../api/endpoints';
import { syncWishlist } from '../redux/slices/wishlistSlice';
import { Grid } from '../components/campground/Card';
import Status from '../components/common/Status';

export default function Wishlist() {
  const result = useApi(endpoints.wishlist);
  const dispatch = useDispatch();
  const ids = useSelector(s => s.wishlist.ids);
  useEffect(() => {
    if (result.data) dispatch(syncWishlist(result.data.map(stay => stay._id)));
  }, [result.data, dispatch]);
  const stays = result.data?.filter(stay => ids.includes(stay._id));
  return <div className="dashboard-wishlist">
    <h1 className="mb-8 text-3xl font-bold">My wishlist</h1>
    {!stays ? <Status {...result} /> : stays.length ? <Grid stays={stays} /> :
      <div className="py-16 text-center">
        <Heart className="mx-auto mb-5 text-forest" size={36} />
        <h2>No saved stays yet</h2><p className="my-5 text-muted">Tap the heart on a stay to save it here.</p>
        <Link className="primary" to="/campgrounds">Explore stays</Link>
      </div>}
  </div>;
}
