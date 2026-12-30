import { useState } from 'react';
import api from '../../api/axios';
import { endpoints } from '../../api/endpoints';
import { message } from '../../hooks/useApi';
import { money } from '../../utils/stays';

function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

export default function Payment({ booking, user, reload }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = endpoints.booking(booking._id);
  const guest = user?.id === booking.user?._id;
  const due = new Date(booking.paymentDue);

  async function pay() {
    setBusy(true);
    setError('');
    try {
      await loadCheckout();
      const { data } = await api.post(path + '/order');
      const key = import.meta.env.VITE_RAZORPAY_KEY_ID || data.data.key;
      if (key !== data.data.key) {
        setBusy(false);
        setError('Checkout configuration changed. Please refresh or contact support.');
        return;
      }
      let failed = false;
      const checkout = new window.Razorpay({
        ...data.data, key, name: 'CampWise', description: booking.bookingReference,
        prefill: { email: user.email, name: user.fullName || user.username },
        modal: { ondismiss: () => {
          if (!failed) setError('Checkout cancelled. You can retry before the payment deadline.');
          setBusy(false);
          reload();
        } },
        handler: async response => {
          setError('');
          try {
            const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = response;
            await api.post(path + '/verify', { razorpay_order_id, razorpay_payment_id, razorpay_signature });
          } catch (err) {
            setError(err.response ? message(err) : 'Payment verification is pending. Refresh before retrying.');
          } finally {
            setBusy(false);
            reload();
          }
        },
      });
      checkout.on('payment.failed', response => {
        failed = true;
        setError(response.error?.description || 'Payment failed. Please try again.');
      });
      checkout.open();
    } catch (err) {
      setBusy(false);
      setError(err.response ? message(err) : 'Unable to load Razorpay checkout. Please try again.');
      reload();
    }
  }

  return <div className="space-y-3 rounded-xl bg-mist p-4 text-sm">
    <strong>Host approved · Payment required</strong>
    <p>Complete test payment by {due.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata',
      dateStyle: 'medium', timeStyle: 'short' })} IST to secure this stay.</p>
    {guest && <button className="primary w-full" disabled={busy} onClick={pay}>
      {busy ? 'Processing…' : 'Pay ' + money(booking.totalPrice) + ' with Razorpay'}
    </button>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <button className="text-forest underline" disabled={busy} onClick={reload}>Refresh payment status</button>
  </div>;
}
