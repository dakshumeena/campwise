const Razorpay = require('razorpay');
const ExpressError = require('../utils/ExpressError');

function keys() {
  const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = process.env;
  if (!key?.startsWith('rzp_test_') || !secret) {
    throw new ExpressError('Razorpay test checkout is not configured.', 503);
  }
  return { key, secret };
}

async function razorpay(request) {
  const { key, secret } = keys();
  const client = new Razorpay({ key_id: key, key_secret: secret });
  client.api.rq.defaults.timeout = 10000;
  try {
    return await request(client);
  } catch (error) {
    if (error?.statusCode === 401) throw new ExpressError('Razorpay authentication failed.', 401);
    throw new ExpressError('Razorpay request failed. Refresh the booking and try again.', 500);
  }
}

module.exports = { keys, razorpay };
