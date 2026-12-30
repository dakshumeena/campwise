import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { endpoints } from '../../api/endpoints';
import { message } from '../../hooks/useApi';
import Dialog from '../common/Dialog';

const stars = [1,2,3,4,5];
function ReviewForm({ id, existing, done, cancel }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!rating) return toast.error('Choose a star rating.');
    const body = e.currentTarget.elements.body.value.trim();
    if (!body) return toast.error('Write a review first.');
    setBusy(true);
    try {
      if (existing) await api.patch(endpoints.review(id, existing._id), { body, rating });
      else await api.post(endpoints.reviews(id), { body, rating });
      done();
      toast.success(existing ? 'Review updated' : 'Review published');
    } catch (err) { setBusy(false); toast.error(message(err)); }
  }
  return <form className="my-6 rounded-2xl bg-mist p-5" onSubmit={submit}>
    <fieldset disabled={busy}><legend className="font-semibold">{existing ? 'Edit your review' : 'How was your stay?'}</legend>
      <div className="my-3 flex" onMouseLeave={() => setHover(0)}>
        {stars.map(n => <button key={n} type="button" className="p-1" aria-label={n + (n === 1 ? ' star' : ' stars')}
          aria-pressed={rating === n} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>
          <Star className={n <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-400'} />
        </button>)}
      </div>
      <label className="field">Your review<textarea rows={3} maxLength={3000} required name="body" defaultValue={existing?.body} /></label>
      <div className="mt-4 flex gap-5"><button className="primary">{busy ? 'Saving…' : existing ? 'Save review' : 'Post review'}</button>
        {cancel && <button type="button" onClick={cancel}>Cancel</button>}</div>
    </fieldset>
  </form>;
}

export default function Reviews({ stay, user, hasCompletedStay, reload }) {
  const [edit, setEdit] = useState(null);
  const [remove, setRemove] = useState(null);
  const [busy, setBusy] = useState(false);
  const reviews = [...stay.reviews].reverse();
  const mine = review => !!user && review.author?._id === user.id;
  const host = user && stay.author?._id === user.id;
  const canReview = user && !host && hasCompletedStay;

  async function destroy() {
    setBusy(true);
    try {
      await api.delete(endpoints.review(stay._id, remove));
      reload();
      toast.success('Review deleted');
    } catch (err) { toast.error(message(err)); }
    finally { setBusy(false); setRemove(null); }
  }

  return <section id="reviews">
    <h2>Reviews ({reviews.length})</h2>
    {!user ? <Link to="/login" state={{ destination: '/campgrounds/' + stay._id }} className="my-4 inline-block text-forest underline">Sign in to review</Link> :
      !host && !hasCompletedStay && <p className="my-4 text-muted">You can review this campground after checking out of a confirmed stay here.</p>}
    {canReview && !reviews.some(mine) && <ReviewForm id={stay._id} done={reload} />}
    {!reviews.length && <p className="mt-4 text-muted">No guest reviews yet.</p>}
    {reviews.map(review => canReview && mine(review) && edit === review._id ?
      <ReviewForm key={review._id} id={stay._id} existing={review} cancel={() => setEdit(null)} done={() => { setEdit(null); reload(); }} /> :
      <article key={review._id} className="mt-5 rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap justify-between gap-2"><strong>{review.author?.username || 'Former guest'}</strong>
          <div className="flex" aria-label={review.rating + ' stars'}>{stars.map(n =>
            <Star key={n} size={17} className={n <= review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'} />)}</div>
        </div>
        {review.createdAt && <time className="text-sm text-muted">{new Date(review.createdAt).toLocaleDateString('en-IN')}</time>}
        <p className="mt-3 whitespace-pre-line">{review.body}</p>
        {mine(review) && <div className="mt-4 flex gap-5 text-sm font-semibold">
          {canReview && <button className="text-forest" onClick={() => setEdit(review._id)}>Edit review</button>}
          <button className="text-red-700" onClick={() => setRemove(review._id)}>Delete review</button>
        </div>}
      </article>)}
    {remove && <Dialog title="Delete your review?" close={() => !busy && setRemove(null)}>
      <p>This will permanently remove your rating and comment.</p>
      <div className="mt-6 flex justify-end gap-4"><button disabled={busy} onClick={() => setRemove(null)}>Cancel</button>
        <button disabled={busy} className="primary bg-red-700" onClick={destroy}>Delete review</button></div>
    </Dialog>}
  </section>;
}
