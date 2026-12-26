# Progress

Updated 26 December 2026. Details of each check are in `TESTING.md`.

**Built, with automated tests passing (test data only)**
- Order creation, stock, cancellation and status rules
- Dealer approval, wholesale prices and bulk minimums
- Razorpay order, signature check and payment recovery
- Service booking and status rules
- All main mobile screens, cart and checkout
- Instagram product selection, daily lock and workflow file

**Live**
- Admin panel and API: https://aquapure-admin-zeta.vercel.app (Vercel Hobby plan)
- Firebase rules published, admin account working (confirmed by the project owner)
- Cash on Delivery order from the phone: synced to the admin panel, and the status change synced back (tested by the owner)
- Dealer approval, a wholesale bulk order and a service booking from the phone
- 80 products in Firestore: the 60 originals unchanged, plus 20 dispensers, pumps, filters and spares

**Built, not yet tested on live services**
- Firestore rules emulator tests (written; they need Java)
- Service status change on a phone
- Razorpay checkout on a phone, map picker, image zoom
- FCM push, EmailJS email, TextBee SMS
- n8n run and Instagram publishing
- APK use on the phone (built on Expo, free plan)

**Not built**
- Referral system (bonus), automatic refunds
- WhatsApp Status (bonus) exists only as a disabled, untested node

**Blocked until you act** (steps are in `README.md`)
1. Images for the 20 new products (0 of 20 made). Cloudflare refuses every AI model on the account with 429 code 4006 (daily allowance used up), although its dashboard shows 0 of 10,000 used and the limit resets at 00:00 UTC (5:30 AM IST). Others have reported the same fault (cloudflare/developer-platform issue 220). The app hides products without an image; nothing was deleted. To finish later: `cd mobile-app; node scripts/generateImages.cjs 20`. They then appear by themselves
2. **Razorpay account verification.** On 26 December, Razorpay's sign-up required PAN verification with no way to skip it, so there are no test keys yet. The integration is built and deployed, but no Razorpay payment has been made. Until keys are added, the server refuses online payment before creating an order, and Cash on Delivery works. To finish: complete Razorpay's verification, add the two test keys (README, step 4), redeploy, then run the two Razorpay checks in TESTING.md
3. EmailJS and TextBee accounts
4. Instagram token, and a first live run of the n8n workflow

**Differences from the brief**
- The PDF asks for dispensers, pumps, filters and spares. The catalog had only purifiers, so 20 products were added.
- `AGENTS.md` recommends Expo Router. The existing `App.js` and `screens/` structure was kept, as the brief asked.
