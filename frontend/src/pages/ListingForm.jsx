import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ImagePlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { endpoints } from '../api/endpoints';
import useApi, { message } from '../hooks/useApi';
import Status from '../components/common/Status';
import Amenities from '../components/campground/Amenities';
import { photo, fallback } from '../utils/stays';

function Preview({ file }) {
  const [url, setUrl] = useState();
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return <img src={url} className="size-full object-cover" alt={file.name} />;
}

export default function ListingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(s => s.auth.user);
  const options = useApi(endpoints.listingOptions);
  const result = useApi(id && endpoints.campground(id));
  const [files, setFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!options.data || (id && !result.data)) return <div className="wrap"><Status {...(!options.data ? options : result)} /></div>;
  const stay = result.data?.campground || {};
  if (id && stay.author?._id !== user.id) return <p className="wrap py-12">Only the host can edit this listing.</p>;
  const kept = (stay.images || []).filter(img => !removed.includes(img.filename));

  function addFiles(event) {
    const selected = [...event.target.files];
    event.target.value = '';
    if (selected.length + files.length + kept.length > 8) return toast.error('Select up to 8 images in total.');
    if (selected.some(f => !['image/jpeg','image/png'].includes(f.type) || f.size > 5*1024*1024)) {
      return toast.error('Use JPG or PNG files up to 5 MB each.');
    }
    setFiles([...files, ...selected]);
  }

  async function submit(event) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    if (!body.has('amenities')) body.set('amenities', '');
    for (const file of files) body.append('image', file);
    for (const name of removed) body.append('deleteImages', name);
    setBusy(true);
    setError('');
    try {
      const { data } = id ? await api.patch(endpoints.campground(id), body, { timeout: 120000 }) :
        await api.post(endpoints.campgrounds, body, { timeout: 120000 });
      toast.success(data.message);
      navigate('/campgrounds/' + data.data._id, { replace: true });
    } catch (err) {
      setError(message(err));
      setBusy(false);
      toast.error(message(err));
    }
  }
  return <form className="wrap max-w-4xl py-10" onSubmit={submit}>
    <h1 className="mb-8 text-3xl font-bold tracking-tight">{id ? 'Edit campground' : 'List your campground'}</h1>
    <fieldset disabled={busy} className="space-y-6">
      <section className="panel grid gap-5 sm:grid-cols-2">
        <label className="field sm:col-span-2">Campground name<input required maxLength={150} name="title" defaultValue={stay.title} /></label>
        <label className="field">Category<select required name="category" defaultValue={stay.category || ''}>
          <option value="" disabled>Select a category</option>{options.data.categories.map(c => <option key={c}>{c}</option>)}
        </select></label>
        <label className="field">Maximum guests<input required type="number" min="1" name="maxGuests" defaultValue={stay.maxGuests} /></label>
        <label className="field">Price per night (₹)<input required type="number" min="1" step="0.01" name="price" defaultValue={stay.price} /></label>
        <label className="field">Location for map<input required maxLength={250} name="location" placeholder="Area, city and state" defaultValue={stay.location} /></label>
        <label className="field">City<input required maxLength={100} name="city" defaultValue={stay.city} /></label>
        <label className="field">State or territory<input required maxLength={100} name="state" defaultValue={stay.state} /></label>
        <label className="field">Check-in time<input required type="time" name="checkInTime" defaultValue={stay.checkInTime} /></label>
        <label className="field">Check-out time<input required type="time" name="checkOutTime" defaultValue={stay.checkOutTime} /></label>
        <label className="field sm:col-span-2">Description<textarea required maxLength={10000} rows={5} name="description" defaultValue={stay.description} /></label>
      </section>
      <section className="panel"><h2 className="mb-5">Amenities</h2>
        <Amenities items={options.data.amenities} selected={stay.amenities || []} />
      </section>
      <section className="panel"><h2>Photos</h2>
        <p className="my-3 text-sm text-muted">Up to 8 JPG or PNG files, 5 MB each. The first photo is the cover.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kept.map((img,i) => <div className="relative aspect-square overflow-hidden rounded-xl" key={img._id || i}>
            <img className="size-full object-cover" src={photo(img.url,400)} onError={fallback} alt={'Current photo ' + (i+1)} />
            {img.filename && <button type="button" className="remove-photo" aria-label="Remove current photo" onClick={() => setRemoved([...removed,img.filename])}><X size={16} /></button>}
          </div>)}
          {files.map((file,i) => <div className="relative aspect-square overflow-hidden rounded-xl" key={file.name+i}>
            <Preview file={file} />
            <button type="button" className="remove-photo" aria-label="Remove selected photo" onClick={() => setFiles(files.filter((_,j) => j !== i))}><X size={16} /></button>
          </div>)}
        </div>
        <label className="outline-btn mt-4 cursor-pointer focus-within:ring-2"><ImagePlus size={18} /> Add photos
          <input type="file" className="sr-only" multiple accept="image/jpeg,image/png" onChange={addFiles} />
        </label>
        {!!removed.length && <button className="ml-4 text-sm underline" type="button" onClick={() => setRemoved([])}>Undo removals</button>}
      </section>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="flex items-center justify-end gap-5">
        <Link to={id ? '/campgrounds/' + id : '/campgrounds'} onClick={e => busy && e.preventDefault()}>Cancel</Link>
        <button className="primary">{busy ? 'Saving…' : id ? 'Save changes' : 'Publish campground'}</button>
      </div>
    </fieldset>
  </form>;
}
