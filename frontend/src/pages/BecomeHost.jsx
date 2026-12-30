import { Link } from 'react-router-dom';
import { ArrowRight, IndianRupee, CalendarCheck, MapPinned } from 'lucide-react';

export default function BecomeHost() {
  return <div className="wrap py-10 md:py-16">
    <section className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
      <div>
        <p className="mb-5 text-sm font-bold tracking-widest text-forest uppercase">Host with CampWise</p>
        <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight lg:text-7xl">Welcome guests to your patch of nature.</h1>
        <p className="my-6 max-w-lg text-lg leading-8 text-muted">Turn a forest clearing, riverside cottage or mountain campsite into a place travellers can discover.</p>
        <Link to="/campgrounds/new" className="primary">List your campground <ArrowRight size={18} /></Link>
      </div>
      <img className="h-72 w-full rounded-3xl object-cover md:h-[480px]" src="/forest.jpg" alt="Tents illuminated among tall forest trees" />
    </section>
    <section className="my-16">
      <h2>Why host with CampWise?</h2>
      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {[[IndianRupee, 'Set your own price', 'Choose your nightly rate in rupees and let guests pay online after approval (test mode).'],
          [CalendarCheck, 'Choose each stay', 'Review the dates and group size before approving or declining a request.'],
          [MapPinned, 'Introduce your area', 'Tell guests about the trails, viewpoints and local experiences near your stay.']].map(([Icon,title,text]) =>
          <article className="panel" key={title}><Icon className="text-forest" size={30} />
            <h3 className="my-3 text-xl font-bold">{title}</h3><p className="leading-relaxed text-muted">{text}</p></article>)}
      </div>
    </section>
    <section className="rounded-3xl bg-green-50 p-8 md:p-12">
      <h2>How hosting works</h2>
      <ol className="my-7 grid gap-6 md:grid-cols-3">
        {['Sign in with your CampWise account.', 'Add photos, amenities, capacity and nightly price.', 'Publish your stay and manage requests in the host dashboard.'].map((text,i) =>
          <li key={text} className="flex gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-forest text-white">{i+1}</span>{text}</li>)}
      </ol>
      <Link to="/host" className="outline-btn">Open host dashboard <ArrowRight size={17} /></Link>
    </section>
  </div>;
}
