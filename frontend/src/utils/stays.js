export const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR',
  minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(value);
export const place = stay => [stay.city, stay.state].filter(Boolean).join(', ') || stay.location;
export const explore = q => '/campgrounds?' + new URLSearchParams({ q });
export const photo = (url, width = 700) => {
  if (!url) return '/camp.jpg';
  return url.includes('res.cloudinary.com/') ?
    url.replace('/upload/', '/upload/f_auto,q_auto,w_' + width + ',c_limit/') : url;
};
export function fallback(event) {
  const img = event.currentTarget;
  if (img.getAttribute('src') !== '/camp.jpg') img.src = '/camp.jpg';
}
