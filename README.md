# CampWise

Find a campground, save it and request a stay. Hosts manage listings and decide requests using the same account they use to travel. Host approval reserves the nights for 24 hours or until the end of check-in day in India, whichever comes first. A captured Razorpay test payment confirms the reservation. Unpaid holds expire on the next availability or booking lookup. Existing confirmed bookings keep their original terms.

## Razorpay test checkout

1. Copy the Razorpay entries from .env.example into the root .env. Use a Test Mode key ID starting with rzp_test_ and its secret. Vite expands VITE_RAZORPAY_KEY_ID from the public key ID. Never prefix a secret with VITE_. Restart both servers and rebuild the frontend after rotating keys. Live keys are rejected.
2. Enable automatic capture in the test account. Configure a test webhook for `payment.captured`, `order.paid`, `refund.created`, `refund.processed` and `refund.failed` at https://YOUR-HOST/api/payments/webhook with a separate signing secret matching RAZORPAY_WEBHOOK_SECRET. Local development needs a public HTTPS endpoint for webhooks. The checkout callback also verifies payments directly.
3. Restart the backend. Request a stay as a guest, approve as the host, then open My bookings → Pay now as the guest. Use Razorpay test details only. Verify that both dashboards show confirmation.
4. Cancelling a paid upcoming stay requests a full test refund. A payment captured after expiry or cancellation also triggers a refund. The booking stays closed. Dashboard → Payment history shows captured payments, refund progress and downloadable PDF test invoices. Host earnings excludes cancelled and expired stays from net earnings. All amounts are simulated, before fees and taxes. No host payouts occur.
5. In the test dashboard open Account & Settings → Webhooks. Use the signing secret from the backend environment. Verify delivery of the five events above after deploying. The backend checks the signature against the raw request body. See [webhook setup](https://razorpay.com/docs/webhooks/setup-edit-payments/) and [refund events](https://razorpay.com/docs/webhooks/refunds/).

## Refund retries

The persistent Node server reconciles pending refunds every five minutes. On serverless hosting, schedule `npm run payments:retry` on a worker with the same backend environment. It can also run once from the project root. Refund requests reuse the same payment, amount and idempotency key on transport failures. Investigate terminal FAILED refunds or older paid cancellations without refund records in the Razorpay test dashboard before taking further action.

See [Razorpay Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [webhook validation](https://razorpay.com/docs/webhooks/validate-test/).

## Run locally

Use Node.js 22.13 or later in the 22 series, npm 10 and MongoDB. Run commands from the repository root. The npm workspaces share one lockfile.

1. Run `npm ci`.
2. Keep your existing root `.env`. For a fresh checkout only, copy [.env.example](.env.example) to `.env` and configure the values below.
3. Start MongoDB. Run `npm run dev:backend` in one terminal and `npm run dev:frontend` in another.
4. Open [CampWise](http://localhost:5173). Register a host and a separate guest for the booking walkthrough.

Vite proxies /api to http://localhost:3000. If you change PORT, set `$env:BACKEND_ORIGIN="http://localhost:4000"` with the matching port in the frontend PowerShell terminal. Use localhost consistently. For a single local server, run `npm run build` followed by `npm start` and open http://localhost:3000.

| Setting | Use |
| --- | --- |
| MONGO_URI | MongoDB connection string including the database name. Used for data and sessions. |
| SESSION_SECRET | Stable random secret of at least 32 characters. Generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. |
| MAPTILER_API_KEY | Server-side geocoding for new and changed locations. The detail map embeds OpenStreetMap. |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_KEY, CLOUDINARY_SECRET | Cloudinary account for listing photos. |
| PORT, NODE_ENV | Defaults for local development are 3000 and development in the example. |
| TRUST_PROXY | Set to 1 only for one trusted HTTPS reverse proxy. |
| FRONTEND_ORIGIN | Optional additional allowed browser origin including scheme and port. The React client uses relative /api URLs. |

Keep credentials on the server. Never put them in frontend code or commit the .env file.

For optional local sample data, point MONGO_URI at a development database and run `node backend/seeds/index.js yourUsername` after registration. This adds up to ten stays and skips matching titles and locations. Sample photos come from Unsplash. Review prices before publishing any existing records. The UI treats amounts as INR without currency conversion.

## Verify the main flows

1. Visit /become-a-host and publish a listing at /campgrounds/new. Edit it through /dashboard/campgrounds. Check the gallery and map.
2. In a different browser profile, sign in as the guest. Search /campgrounds, filter by price and amenities, save a stay to /wishlist and verify that reviews require a completed confirmed stay.
3. Choose two future nights within capacity. Check the nightly rate and total on /reserve/:id. Submit once and save the reference from /bookings/:bookingId.
4. As the owner, check /host and approve the request in /host/requests. Verify the guest sees AWAITING_PAYMENT in /dashboard/bookings. Complete test checkout and verify CONFIRMED. Try an overlapping request and a stay starting on the checkout day.
5. Cancel the upcoming stay as the guest. Verify the dates reopen. Submit another request and reject it as the host. Review /dashboard/reviews, /profile and sign out.

Run `npm test` for Jest and `npm run build` for the production bundle. Run `npm run test:integration` against a disposable local MongoDB on port 27017 or set TEST_MONGO_PORT. The three scripts use random loopback databases and drop them afterwards. They test authentication, listing ownership, reviews, concurrent bookings and dashboard access. External payment, upload and geocoding calls are simulated. Verify those providers separately in staging.

## Architecture and API

The React app in [frontend/src](frontend/src) uses Vite, Tailwind CSS, React Router, Redux Toolkit and Axios. [backend/app.js](backend/app.js) serves the Express API and frontend/dist. Passport restores the session from an HTTP-only cookie backed by MongoDB. The client reads the CSRF token from GET /api/auth/me and sends X-CSRF-Token on writes. Login and registration rotate the token.

| API under /api | Methods | Purpose |
| --- | --- | --- |
| /auth/register, /auth/login, /auth/logout | POST | Account and session |
| /auth/profile | PATCH | Email, full name and phone |
| /home, /campgrounds/options | GET | Destinations, featured stays and filter choices |
| /campgrounds | GET, POST | Search or publish |
| /campgrounds/:id | GET, PATCH, DELETE | Details, owner edits or archive |
| /campgrounds/:id/reviews | GET, POST | Read or submit reviews |
| /campgrounds/:id/reviews/:reviewId | GET, PATCH, DELETE | Individual review |
| /wishlist, /wishlist/:id | GET collection, PUT or DELETE item | Saved stays |
| /campgrounds/:id/quote | GET | Validate dates, capacity and price |
| /campgrounds/:id/bookings | POST | Request a stay |
| /bookings/me, /bookings/:bookingId | GET | Guest history or a booking visible to its guest and host |
| /bookings/:bookingId/order or /verify | POST | Guest checkout and payment verification |
| /payments/webhook | POST | Signed Razorpay payment and refund events |
| /dashboard/payments | GET | Guest payments and refund status |
| /bookings/:bookingId/invoice | GET | Paying guest's PDF test invoice |
| /host/earnings | GET | Host payment totals and transaction history |
| /bookings/:bookingId/approve, /reject or /cancel | PATCH | Host decision or guest cancellation under the booking URL |
| /dashboard, /dashboard/reviews, /dashboard/campgrounds | GET | Current user's summary, reviews and listings |
| /host | GET | Owner statistics and requests with optional status filter |

Try `/api/campgrounds?q=Manali&minPrice=500&guests=2&amenities=WiFi&sort=rating&page=1`. Listing uploads use repeated image fields with up to eight JPEG or PNG photos of up to 5 MB each. Archiving keeps historical bookings and reviews.

### Booking rules

Send checkIn and checkOut as YYYY-MM-DD and guests as a positive integer. Pass the quoted total as expectedTotal on submission to detect a rate change. The server calculates the price in paise and stores the rate and total. Stays last 1–30 nights. Dates use the India calendar. Guests can cancel requests, payment holds or confirmed stays before the check-in day.

Pending requests can overlap. The same guest cannot submit the same active dates twice for a listing. Approval checks confirmed stays and active holds again and records each occupied night in one conditional write. A unique MongoDB index on campground and occupiedNights prevents concurrent approvals for the same night. Checkout is exclusive. Cancellation releases those nights. See [booking rules](backend/services/bookings.js) and [indexes](backend/models/booking.js).

## Upgrade existing data

Back up MongoDB and test on a staging copy. Keep existing user IDs and Passport credentials. Missing legacy capacity defaults to ten guests. The app accepts lowercase booking statuses and checks legacy confirmed dates even without indexed nights.

- Run `npm run migrate:bookings` for a read-only report against MONGO_URI. Inspect skipped IDs and resolve invalid dates or totals manually.
- To persist missing references, night counts, derived nightly rates and uppercase statuses, pause booking writes and run `npm run migrate:bookings -- --apply`. Repeat the dry run and check for unexpected differences. This optional script preserves totals and does not reconstruct missing historical decisions.
- For older reviews, run `npm run migrate:reviews` to preview missing campground links and rating updates. Inspect skipped campground IDs for conflicting, shared or missing references. After backup and staging checks, pause review writes and run `npm run migrate:reviews -- --apply`. Verify the report with a second preview. Existing review links are preserved.
- Keep the booking indexes enabled. Ensure the database account can create them and check for index errors before accepting requests. Retire old booking writers before switching traffic.

## Deploy as one Node service

1. Use the repository root and Node 22. Set the build command to `npm ci --include=dev && npm run build` and the start command to `npm start`. Keep frontend/dist in the release.
2. Supply the server settings above through the host's environment. Set NODE_ENV to production, configure MongoDB network access and use a stable SESSION_SECRET across instances.
3. Serve the app over HTTPS. Preserve the public host and scheme through your proxy. Production session cookies require HTTPS. Route both /api and browser paths to Express. Allow enough request size for multipart uploads.
4. Check /api/health for process responsiveness, then /api/campgrounds for database access. Refresh /host/requests directly, sign in, upload a test photo and complete a staging booking with two accounts.
5. Retain the previous release and database backup for rollback. Avoid running different versions of the booking writer simultaneously.

## Render and Vercel

Use the repository root on both hosts. Each site serves its own frontend and API. Set the server variables listed above and the three Razorpay test variables in each host's settings. Use a separate stable SESSION_SECRET per site, NODE_ENV=production and TRUST_PROXY=1 behind the platform proxy. Leave VITE_RAZORPAY_KEY_ID unset to use the public key returned by the order endpoint.

- **Render** — For an existing service, apply the build, start, health check and environment settings from [render.yaml](render.yaml) to that service. Use a Blueprint only for a new service. Preserve the existing session secret if already configured.
- **Vercel** — Import the repository with the Other preset and Node 22.x. Keep build and output overrides off. [vercel.json](vercel.json) builds the Vite site and routes /api requests to Express. Test a direct refresh of /dashboard/payments, a login, a small upload and a PDF download. Large uploads can exceed function request limits.
- **Shared database** — If both sites share MongoDB, use the same Razorpay test account. Register one webhook at the stable Render URL under /api/payments/webhook. Render runs the refund retry worker. Avoid scheduling a second worker for the same database.

Test the feature branch before merging into the production branch. Check /api/health and /api/campgrounds on each hostname before directing users to it.
