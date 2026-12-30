import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Navigation, Pagination, Keyboard } from 'swiper/modules';
import { Link } from 'react-router-dom';
import { photo, fallback } from '../../utils/stays';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

export default function Photos({ stay, to, state, start = 0, full = false }) {
  const images = stay.images?.length ? stay.images : [{}];
  function slide(image, index) {
    const img = <img className={full ? 'size-full object-contain' : 'cover'}
      src={photo(image.url, full ? 2000 : to ? 700 : 1100)} alt={stay.title + ' – photo ' + (index+1)}
      onError={fallback} loading={full && start === index ? 'eager' : 'lazy'} />;
    return to ? <Link className="block size-full" to={to} state={state}>{img}</Link> : img;
  }
  if (images.length === 1) return slide(images[0], 0);
  return <Swiper className="size-full" modules={[A11y, Navigation, Pagination, Keyboard]} initialSlide={start}
    navigation rewind keyboard={{ enabled: full }} pagination={{ clickable: true, dynamicBullets: true }}>
    {images.map((image, i) => <SwiperSlide key={image._id || i}>{slide(image, i)}</SwiperSlide>)}
  </Swiper>;
}
