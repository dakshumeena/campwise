require('../config/env');
const mongoose = require('mongoose');
const retryPayments = require('../services/retryPayments');

mongoose.connect(process.env.MONGO_URI).then(retryPayments).catch(() => {
  console.error('Payment reconciliation failed. Check database access.');
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
