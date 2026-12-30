const app = require('./app');
const retryPayments = require('./services/retryPayments');
const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`CampWise listening on port ${port}`);
});

// Hosted functions can schedule the same worker via npm run payments:retry.
async function reconcile() {
  try {
    await retryPayments();
  } catch {
    console.error('Payment reconciliation failed. Will retry in five minutes.');
  }
  setTimeout(reconcile, 300000).unref();
}
if (process.env.MONGO_URI) setTimeout(reconcile, 300000).unref();
