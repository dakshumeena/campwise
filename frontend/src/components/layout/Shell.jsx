import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, TentTree } from 'lucide-react';
import AccountMenu from '../auth/AccountMenu';
import { explore } from '../../utils/stays';

function Brand() {
  return <Link to="/" className="flex items-center gap-1 text-xl font-extrabold tracking-tight text-forest sm:text-2xl">
    <TentTree size={34} strokeWidth={2.4} />CampWise</Link>;
}

export default function Shell({ destinations = [], children }) {
  const menu = useRef(null);
  const location = useLocation();
  useEffect(() => {
    menu.current.open = false;
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    function close(e) {
      if (e.key === 'Escape' || !menu.current.contains(e.target)) menu.current.open = false;
    }
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);
  return <div className="flex min-h-dvh flex-col text-ink">
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white">
      <nav className="wrap flex h-[72px] items-center justify-between gap-2 text-sm font-semibold md:gap-8">
        <Brand />
        <details ref={menu} className="ml-auto max-md:order-last max-md:ml-0">
          <summary className="flex cursor-pointer list-none items-center gap-2 hover:text-forest" aria-label="Explore stays">
            <Menu className="md:hidden" /><span className="hidden md:inline">Explore stays</span><ChevronDown size={16} className="hidden md:block" />
          </summary>
          <div className="absolute inset-x-0 top-full max-h-[75dvh] overflow-auto border-t border-slate-100 bg-white py-7 shadow-lg"
            onClick={e => { if (e.target.closest('a')) menu.current.open = false; }}>
            <div className="wrap">
              <div className="flex gap-6 text-forest"><Link to="/campgrounds">All stays →</Link><Link to="/become-a-host" className="md:hidden">Become a host</Link></div>
              <div className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-4">
                {destinations.map(d => <Link key={d._id} to={explore(d._id)} className="hover:underline">{d._id}
                  <span className="block font-normal text-muted">{d.state}</span></Link>)}
              </div>
            </div>
          </div>
        </details>
        <Link to="/become-a-host" className="hidden hover:text-forest md:block">Become a host</Link>
        <AccountMenu />
      </nav>
    </header>
    <main className="flex-1">{children}</main>
    <footer className="mt-16 border-t border-slate-200 bg-mist py-10">
      <div className="wrap flex flex-wrap items-center justify-between gap-6 text-sm">
        <Brand /><Link to="/campgrounds">Explore stays</Link><Link to="/campgrounds/new">List your campground</Link>
        <Link to="/profile">My profile</Link><span className="text-muted">© {new Date().getFullYear()} CampWise</span>
      </div>
    </footer>
  </div>;
}
