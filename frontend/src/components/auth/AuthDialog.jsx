import { useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, TentTree, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { submitAccount } from '../../redux/slices/authSlice';

export default function AuthDialog({ mode, destination }) {
  const dialog = useRef(null);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signup = mode === 'register';

  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    node.querySelector('input').focus();
    return () => node.close();
  }, []);

  function close() {
    if (!busy) navigate('/', { replace: true });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await dispatch(submitAccount(mode, Object.fromEntries(new FormData(event.currentTarget))));
      toast.success(signup ? 'Welcome to CampWise!' : 'Welcome back!');
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="auth-title" onCancel={e => { e.preventDefault(); close(); }}
      className="m-auto max-h-[94dvh] w-[min(94vw,440px)] rounded-3xl bg-white p-6 text-ink shadow-2xl backdrop:bg-slate-950/55 sm:p-8">
      <div className="flex items-center justify-between">
        <TentTree className="text-forest" size={34} />
        <button aria-label="Close" disabled={busy} onClick={close} className="rounded-full bg-mist p-2"><X size={19} /></button>
      </div>
      <h1 id="auth-title" className="mt-5 text-2xl font-bold tracking-tight">Welcome to CampWise</h1>
      <nav aria-label="Account access" className="my-6 flex rounded-xl bg-slate-100 p-1">
        {['login', 'register'].map(tab => (
          <Link key={tab} to={'/' + tab} replace state={{ destination }}
            onClick={event => busy && event.preventDefault()}
            aria-current={mode === tab ? 'page' : undefined}
            className="flex-1 rounded-lg py-2.5 text-center text-sm font-semibold text-muted aria-[current=page]:bg-white aria-[current=page]:text-forest aria-[current=page]:shadow-sm">
            {tab === 'login' ? 'Sign in' : 'Register'}
          </Link>
        ))}
      </nav>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="space-y-4">
          <label className="field">Username
            <input name="username" required autoComplete="username" placeholder="Your username"
              minLength={signup ? 3 : undefined} maxLength={signup ? 40 : undefined} />
          </label>
          {signup && <label className="field">Email
            <input type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
          </label>}
          <div className="relative">
            <label className="field">Password
              <input name="password" type={visible ? 'text' : 'password'} required className="pr-12"
                autoComplete={signup ? 'new-password' : 'current-password'}
                minLength={signup ? 8 : undefined} maxLength={signup ? 128 : undefined}
                placeholder={signup ? 'At least 8 characters' : 'Your password'} />
            </label>
            <button type="button" aria-label={visible ? 'Hide password' : 'Show password'}
              className="absolute right-2 bottom-1.5 p-2 text-muted" onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="primary w-full">{busy ? 'Please wait...' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></button>
        </fieldset>
      </form>
    </dialog>
  );
}
