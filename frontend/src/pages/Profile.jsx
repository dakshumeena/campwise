import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { submitAccount } from '../redux/slices/authSlice';

const fields = [
  ['fullName', 'Full name', 'text', 'name'],
  ['email', 'Email', 'email', 'email'],
  ['phone', 'Phone number', 'tel', 'tel'],
];

export default function Profile() {
  const user = useSelector(state => state.auth.user);
  const dispatch = useDispatch();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await dispatch(submitAccount('profile', Object.fromEntries(new FormData(event.currentTarget))));
      setEditing(false);
      toast.success('Profile updated');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
      <Link to="/" className="text-sm font-semibold text-forest">← Home</Link>
      <h1 className="mt-6 text-2xl font-bold">{editing ? 'Edit profile' : 'My profile'}</h1>
      <p className="mb-6 truncate text-muted">@{user.username}</p>
      {editing ? (
        <form onSubmit={save}>
          <fieldset disabled={busy} className="space-y-5">
            {fields.map(([key, label, type, autoComplete]) => (
              <label key={key} className="field">{label}
                <input name={key} type={type} autoComplete={autoComplete} required={key === 'email'} defaultValue={user[key]} />
              </label>
            ))}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex items-center gap-5 text-sm font-semibold">
              <button className="primary">{busy ? 'Saving...' : 'Save changes'}</button>
              <button type="button" onClick={() => { setEditing(false); setError(''); }}>Cancel</button>
            </div>
          </fieldset>
        </form>
      ) : (
        <>
          <dl className="mb-6 divide-y divide-slate-100 border-y border-slate-100">
            {fields.map(([key, label]) => (
              <div key={key} className="py-3">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="break-words font-medium">{user[key] || 'Not added'}</dd>
              </div>
            ))}
          </dl>
          <button className="primary" onClick={() => setEditing(true)}><Pencil size={16} /> Edit profile</button>
        </>
      )}
    </section>
  );
}
