import { useState } from 'react';
import { Images } from 'lucide-react';
import Dialog from '../common/Dialog';
import Photos from './Photos';
import { photo, fallback } from '../../utils/stays';

export default function Gallery({ stay }) {
  const [index, setIndex] = useState(null);
  const shots = stay.images.slice(0, 5);
  if (!shots.length) return <div className="flex h-60 items-center justify-center rounded-2xl bg-mist text-muted">No property photos yet</div>;
  return <div className="relative overflow-hidden rounded-2xl">
    <div className={'gallery shots-' + shots.length}>
      {shots.map((image,i) => <button key={image._id || i} onClick={() => setIndex(i)} className="overflow-hidden">
        <img className="cover" src={photo(image.url, i ? 800 : 1500)} onError={fallback} alt={stay.title + ' photo ' + (i+1)} />
      </button>)}
    </div>
    <div className="aspect-[1.25] md:hidden"><Photos stay={stay} /></div>
    <button onClick={() => setIndex(0)} className="outline-btn absolute right-4 bottom-4 z-10 px-3 py-2 shadow">
      <Images size={16} /> All photos ({stay.images.length})
    </button>
    {index !== null && <Dialog wide title={stay.title} close={() => setIndex(null)}>
      <div className="h-[75dvh] bg-slate-950"><Photos stay={stay} start={index} full /></div>
    </Dialog>}
  </div>;
}
