# Progress

Updated 25 December 2026. Details of each check are in `TESTING.md`.

**Built, with automated tests passing (test data only)**
- Order creation, stock, cancellation and status rules
- Dealer approval, wholesale prices and bulk minimums
- Razorpay order, signature check and payment recovery
- Service booking and status rules
- All main mobile screens, cart and checkout
- Instagram product selection, daily lock and workflow file

**Built, not yet tested on live services**
- Firestore rules (tests written; they need Java)
- Live sync between app, Firestore and admin panel
- Razorpay checkout on a phone, map picker, image zoom
- FCM push, EmailJS email, TextBee SMS
- n8n run and Instagram publishing
- APK build and Vercel deployment

**Not built**
- Referral system (bonus), automatic refunds
- WhatsApp Status (bonus) exists only as a disabled, untested node

**Blocked until you act** (steps are in `README.md`)
1. Service account key, rules deployment, first admin account
2. Vercel deployment and environment variables
3. Razorpay test keys, EmailJS and TextBee accounts
4. `google-services.json` and an Expo account for the APK
5. Instagram token
6. 20 new catalog products and their images

**Differences from the brief**
- The PDF asks for dispensers, pumps, filters and spares. The catalog had only purifiers, so 20 products were added to the data file. They are not in Firestore yet.
- `AGENTS.md` recommends Expo Router. The existing `App.js` and `screens/` structure was kept, as the brief asked.
