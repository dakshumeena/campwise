import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Dialog({ title, close, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dialog.close(); document.body.style.overflow = previous; };
  }, []);
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close(); }}
    className={'m-auto max-h-[94dvh] rounded-2xl bg-white p-5 text-ink shadow-xl backdrop:bg-black/70 sm:p-7 ' +
      (wide ? 'w-[96vw] max-w-none' : 'w-[min(94vw,580px)]')}>
    <div className="mb-5 flex items-center justify-between gap-4">
      <h2 className="text-xl">{title}</h2>
      <button type="button" className="rounded-full bg-mist p-2" aria-label="Close" onClick={close}><X size={18} /></button>
    </div>
    {children}
  </dialog>;
}
