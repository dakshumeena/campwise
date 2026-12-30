import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, Heart, MapPin, Search, TentTree, UsersRound } from 'lucide-react';
import { Grid } from '../components/campground/Card';
import Status from '../components/common/Status';
import { explore, fallback, photo } from '../utils/stays';

function Hero() {
  const navigate = useNavigate();
  function search(event) {
    event.preventDefault();
    const filters = new URLSearchParams(new FormData(event.currentTarget));
    if (!filters.get('guests')) filters.delete('guests');
    if (!filters.get('q')) filters.delete('q');
    navigate('/campgrounds?' + filters);
  }
  return <section className="hero">
    <img className="absolute inset-0 -z-20 size-full -scale-x-100 object-cover object-[center_44%]" src="/summit.jpg" alt="" fetchPriority="high" />
    <div className="wrap">
      <h1 className="text-[clamp(2.75rem,5.1vw,5.5rem)] leading-[1.04] font-extrabold tracking-[-.055em]">
        Find your next<br />outdoor escape<span className="text-accent">.</span>
      </h1>
      <p className="mt-5 max-w-lg text-base leading-relaxed text-white/95 sm:text-lg">Discover campsites, cottages and glamping stays across India.</p>
      <form onSubmit={search} className="mt-8 flex max-w-[710px] flex-wrap items-center gap-2 rounded-2xl bg-white p-2 text-ink shadow-xl sm:flex-nowrap">
        <label className="flex w-full min-w-0 items-center gap-3 px-3 py-2 sm:flex-1">
          <MapPin className="shrink-0 text-forest" /><span className="min-w-0 text-xs font-bold">Destination
          <input name="q" placeholder="Where do you want to go?" className="mt-1 block w-full text-sm font-normal" maxLength={150} /></span>
        </label>
        <label className="flex flex-1 items-center gap-3 px-3 sm:flex-none sm:border-l sm:border-slate-200 sm:px-6">
          <UsersRound className="text-forest" /><span className="text-xs font-bold">Guests
          <select name="guests" className="mt-1 block bg-white text-sm font-normal text-muted">
            <option value="">Add guests</option>{Array.from({ length: 10 }, (_, i) => <option key={i} value={i+1}>{i+1} guest{i ? 's' : ''}</option>)}
          </select></span>
        </label>
        <button className="flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-4 font-semibold text-white transition hover:bg-orange-700">
          <Search size={20} /> Search
        </button>
      </form>
    </div>
  </section>;
}

function Section({ title, to, children }) {
  return <section className="mt-12">
    <div className="mb-6 flex items-center justify-between gap-3"><h2>{title}</h2>
      <Link className="flex shrink-0 items-center gap-1 text-sm font-semibold text-forest hover:underline" to={to}>View all <ArrowRight size={16} /></Link>
    </div>{children}
  </section>;
}

export default function Home({ feed }) {
  const { data } = feed;
  return <>
    <Hero />
    <div className="wrap">
      {!data ? <Status {...feed} /> : <>
        {data.destinations.length > 0 && <Section title="Popular destinations" to="/campgrounds">
          <div className="destinations">
            {data.destinations.slice(0, 5).map((d, index) => (
              <Link className="group relative isolate overflow-hidden rounded-2xl bg-forest" key={d._id} to={explore(d._id)}>
                <img src={photo(d.image || ['/forest.jpg','/camp.jpg','/ridge.jpg','/lake.jpg','/summit.jpg'][index])} alt="" onError={fallback}
                  className="absolute inset-0 -z-20 size-full object-cover transition duration-500 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/80 via-transparent" />
                <div className="p-5 text-white"><h3 className="truncate text-xl font-bold">{d._id}</h3>
                  <p className="mt-1 text-sm">{d.count} stay{d.count > 1 ? 's' : ''}</p></div>
              </Link>
            ))}
          </div>
        </Section>}
        {data.featured.length > 0 && <Section title="Featured campgrounds" to="/campgrounds"><Grid stays={data.featured} /></Section>}
        {data.top.length > 0 && <Section title="Top-rated stays" to="/campgrounds?sort=rating"><Grid stays={data.top} /></Section>}
        {data.recent.length > 0 && <Section title="Recently added" to="/campgrounds?sort=newest"><Grid stays={data.recent} /></Section>}
        {!data.recent.length && <p className="mt-10">No stays are listed yet. <Link className="text-forest underline" to="/campgrounds/new">List the first campground</Link></p>}
      </>}
      <section className="my-16"><h2>Why choose CampWise?</h2>
        <div className="mt-7 grid gap-8 md:grid-cols-3">
          {[[Compass,'Find your setting','Filter by destination, price, guest capacity and amenities.'],
            [Heart,'Keep a shortlist','Save stays to your wishlist and compare them later.'],
            [TentTree,'Know what to expect','Check photos, guest reviews and arrival times before you travel.']].map(([Icon,title,copy]) =>
            <div key={title}><Icon className="mb-4 text-forest" size={30} /><h3 className="text-lg font-bold">{title}</h3><p className="mt-2 text-muted">{copy}</p></div>)}
        </div>
      </section>
      <section className="grid overflow-hidden rounded-3xl bg-[#103b2c] text-white md:grid-cols-2">
        <div className="self-center p-8 lg:p-14"><h2>Share your corner of the outdoors.</h2>
          <p className="my-5 text-green-50">Show guests what makes your place special and manage requests from your own account.</p>
          <Link className="outline-btn text-ink" to="/become-a-host">Become a host <ArrowRight size={16} /></Link>
        </div>
        <img src="/lake.jpg" loading="lazy" alt="Campers gathered around a fire" className="h-64 w-full object-cover md:h-80" />
      </section>
    </div>
  </>;
}
