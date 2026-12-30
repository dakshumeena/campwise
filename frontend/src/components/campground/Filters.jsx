import { useState } from 'react';
import Dialog from '../common/Dialog';
import useApi from '../../hooks/useApi';
import { endpoints } from '../../api/endpoints';
import Status from '../common/Status';

export default function Filters({ params, close, apply }) {
  const options = useApi(endpoints.listingOptions);
  const [error, setError] = useState('');
  function submit(e) {
    e.preventDefault();
    const values = new FormData(e.currentTarget);
    if (values.get('maxPrice') && +values.get('minPrice') > +values.get('maxPrice')) {
      return setError('Maximum price must be at least the minimum price.');
    }
    const next = new URLSearchParams();
    for (const [key, value] of values) if (value) next.append(key, value);
    apply(next);
  }
  return <Dialog title="Filter stays" close={close}>
    {!options.data ? <Status {...options} /> : <form className="space-y-5" onSubmit={submit}>
      <div className="grid grid-cols-2 gap-4">
        <label className="field">Min price (₹)<input type="number" min="0" step="0.01" name="minPrice" defaultValue={params.get('minPrice') || ''} /></label>
        <label className="field">Max price (₹)<input type="number" min="0" step="0.01" name="maxPrice" defaultValue={params.get('maxPrice') || ''} /></label>
        <label className="field">Guests<input type="number" min="1" name="guests" defaultValue={params.get('guests') || ''} /></label>
        <label className="field">Minimum rating<select name="minRating" defaultValue={params.get('minRating') || ''}>
          <option value="">Any</option>{[1,2,3,4,4.5,5].map(n => <option key={n} value={n}>{n} stars</option>)}
        </select></label>
      </div>
      <label className="field">Category<select name="category" defaultValue={params.get('category') || ''}>
        <option value="">All categories</option>{options.data.categories.map(name => <option key={name}>{name}</option>)}
      </select></label>
      <fieldset><legend className="mb-3 text-sm font-semibold">Amenities</legend>
        <div className="grid grid-cols-2 gap-3 text-sm">
          {options.data.amenities.map(name => <label className="flex items-center gap-2" key={name}>
            <input type="checkbox" name="amenities" value={name} defaultChecked={params.getAll('amenities').includes(name)} />{name}
          </label>)}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <div className="sticky bottom-0 flex justify-between bg-white py-2">
        <button type="button" onClick={() => apply(new URLSearchParams())} className="text-sm underline">Reset filters</button>
        <button className="primary">Apply filters</button>
      </div>
    </form>}
  </Dialog>;
}
