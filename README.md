# AquaPure: water purifier e-commerce platform

**Live admin panel:** https://aquapure-admin-zeta.vercel.app

Califnco Round 1 technical assignment. One Firebase project connects an Android app (customers and dealers), a live admin panel, a small secure API and a daily AI Instagram workflow.

## What is in each folder

| Folder | Purpose |
|---|---|
| `mobile-app/` | Expo SDK 58 React Native app for customers and dealers |
| `admin-panel/` | React + Vite dashboard, plus the API in `api/` and `server/` (deployed together on Vercel) |
| `automation/` | n8n workflow and its setup guide |
| `firestore.rules` | Database security rules |
| `TESTING.md`, `DEMO_SCRIPT.md`, `SUBMISSION_CHECKLIST.md`, `PROGRESS.md` | Test report, recording plan, final checks, status |

## Status on 26 December 2026

| Area | Status |
|---|---|
| Registration, catalog (60 purifiers with AI images), cart, Cash on Delivery checkout | Working live |
| Orders and status changes syncing between app, admin panel and Firestore | Working live |
| Dealer approval, wholesale prices, bulk orders | Working live |
| Service booking | Working live |
| Push notifications (FCM) | Built; see `TESTING.md` for the test result |
| Razorpay test mode | Built, inactive: sign-up requires PAN verification |
| Email (EmailJS) and SMS (TextBee) | Email connected, delivery not yet confirmed. SMS account not connected |
| Daily Instagram workflow (n8n) | Built, not run live, nothing published |
| 20 dispensers, pumps, filters and spares | In Firestore, hidden in the app until their images are generated |

`TESTING.md` lists what was tested and how.

## How it works

```
Mobile app --- live reads (onSnapshot) ---> Firestore <--- live reads --- Admin panel
    |                                           ^                             |
    +---- orders, payments, bookings ---> Vercel API <---- status changes ----+
                                              |
                 Razorpay test mode, FCM push, EmailJS email, TextBee SMS
n8n (daily) --> API picks product --> Gemini caption --> Cloudflare image --> Cloudinary --> Instagram
```

- **Clients read, the server writes.** The app sends product IDs and quantities, never prices. The API prices the cart, checks stock and dealer approval, and writes the order in one Firestore transaction.
- **No duplicate orders.** The order ID is derived from the user and a request ID, so a retry finds the first order.
- **Payments.** Razorpay posts the result to the API, which checks the HMAC signature, then confirms the amount and status with Razorpay. Only `rzp_test_` keys are accepted.
- **Admin access** is a Firebase custom claim that only the Admin SDK can set.
- **Stock** is reserved when an order is created and returned when it is cancelled.

### Tool choices that differ from the suggestions

| Suggested | Used | Reason |
|---|---|---|
| Hugging Face | Cloudflare Workers AI (FLUX.1 schnell) | Free quota; Gemini image quota returned 429 |
| Google Sheets | Firestore through the API | The catalog already lives there; one record per day also blocks duplicate posts |
| Cloud Functions | Vercel Functions | Cloud Functions need the paid Blaze plan |

## Setup, in order

You need Node.js 22. Commands are for PowerShell and start from the project root unless stated.

### 1. Firebase

1. Firebase console > Project settings > Service accounts > Generate new private key. Save it as `serviceAccountKey.json` in the project root. Git ignores it.
2. Deploy the rules: Firestore Database > Rules, paste all of `firestore.rules`, Publish. Or run `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore`.
3. Create the admin: Authentication > Users > Add user, with a new email that is not a customer or dealer. Then:

```powershell
cd mobile-app; npm install; node scripts/setAdmin.cjs admin@example.com
```

4. Add the missing dispensers, pumps, filters and spares. The first command only previews. Existing products and images are never changed.

```powershell
node scripts/seedProducts.cjs
node scripts/seedProducts.cjs --write
```

5. Create the missing images. Copy `scripts/.env.example` to `scripts/.env` and fill it in. Only products without an image are processed.

```powershell
node scripts/generateImages.cjs 20
```

### 2. Admin panel and API, locally

```powershell
cd admin-panel; npm install; Copy-Item .env.example .env.local
```

Fill in `.env.local`, then run `npm run dev` and open http://localhost:5173. The dev server also runs the API.

### 3. Deploy to Vercel

Live now: https://aquapure-admin-zeta.vercel.app. To deploy a change, run `npx vercel@latest deploy --prod` in `admin-panel`. For a new project:

1. From `admin-panel`, run `npx vercel` and accept the detected Vite settings.
2. Copy the Firebase key as one line, and paste it as `FIREBASE_SERVICE_ACCOUNT_BASE64` in Vercel > Settings > Environment Variables:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path ..\serviceAccountKey.json))) | Set-Clipboard
```

3. Add the other names from `.env.example` (not `FIREBASE_SERVICE_ACCOUNT_PATH`), then run `npx vercel --prod`.

If you deploy from GitHub instead, set Root Directory to `admin-panel`.

### 4. Integrations

| Service | Where | Values |
|---|---|---|
| Razorpay | Dashboard in Test Mode > Account & Settings > API Keys | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`. If checkout reports an unregistered callback, add your Vercel domain to the allowed websites |
| EmailJS | Add an email service and a template. Set the template's To field to `{{to_email}}` and use `{{to_name}}`, `{{subject}}`, `{{message}}`, `{{reference}}` | Service, template, public and private keys. In Account > Security, allow API requests from non-browser apps |
| TextBee | Install its Android app, register the phone, create an API key. SMS uses that phone's SIM plan. Free plan: 50 a day | `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID` |
| Maps | OpenStreetMap, Leaflet and Nominatim | No key needed |

A missing email or SMS key never blocks an order. The admin order view shows each provider's real answer. "Accepted" means the provider took the message, not that it was delivered.

### 5. Mobile app in Expo Go

Copy `mobile-app/.env.example` to `mobile-app/.env` and set `EXPO_PUBLIC_API_URL` to the Vercel address. Then:

```powershell
cd mobile-app; npx expo start --port 8082 --clear
```

To test without deploying, run the admin panel with `npm run dev -- --host` and use `http://YOUR-PC-IP:5173` as the URL.

### 6. APK, needed for push notifications

Expo Go on Android cannot receive remote push, so use the APK for the recording.

1. Firebase console > Project settings > Add app > Android, package `com.aquapure.mobile`. Save `google-services.json` in `mobile-app/`.
2. Build with a free Expo account. From `mobile-app`:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p android --profile preview
```

The API address for builds is set in `eas.json`. If `init` cannot save the project ID, add the `extra.eas.projectId` value it prints to `app.json`. Commit `google-services.json` first, because EAS uploads only files Git does not ignore. Open the build link on the phone, download the APK and allow installation from that source.

### 7. Instagram automation

See [automation/README.md](automation/README.md).

## Known limitations

- The app hides products that have no image. The admin panel lists them all.
- An unpaid online order keeps its stock reserved until the customer or admin cancels it.
- Refunds are flagged as "Refund due", not sent automatically.
- **Razorpay is not active yet.** Its sign-up requires PAN verification, so no test keys are configured and no payment has been tested. Choosing online payment shows a clear message; Cash on Delivery works.
- Razorpay does not recommend WebViews. Test cards suit this flow; UPI app switching may not work.
- `npm audit` reports issues in Firebase 12.6.0 and Expo dependencies whose only fixes are breaking upgrades, so they were left.
- n8n must be running at the scheduled time. Vercel, EAS, EmailJS and TextBee free plans have usage limits.
