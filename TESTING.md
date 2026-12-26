# Testing report

Last run: 26 December 2026, Windows 11, Node 22.24.

## Tested and passed

| Check | Command | Result |
|---|---|---|
| Server logic: prices, stock, duplicates, dealer approval and minimums, status paths, payment signatures, wrong amounts, refunds, service booking, daily post lock | `npm test` in `admin-panel` | 21 of 21 |
| Cart and form rules | `npm test` in `mobile-app` | 4 of 4 |
| Mobile screens: customer COD order, failed order, invalid address, dealer pricing, all main screens | `npm test` in `mobile-app` | 6 of 6 |
| n8n workflow file: links, schedule, no secrets, expressions, caption code | `node --test automation/workflow.test.mjs` | 5 of 5 |
| Mobile lint and Android JavaScript bundle | `npx @expo/agent-cli lint`, `npx expo export --platform android` | Passed |
| Admin production build, no server secrets in the bundle | `npm run build` in `admin-panel` | Passed |
| Local API rejects missing logins and a forged payment callback | Manual requests | Passed |
| Dashboard and order details layout | Browser, temporary sample data, since deleted | Dashboard and order drawer viewed |
| Live API at https://aquapure-admin-zeta.vercel.app: rejects missing, fake and wrong credentials and a forged payment; reads Firestore with its stored key; key file and settings are not downloadable | Manual requests | Passed |
| Live admin site: login page loads and hides the orders page when logged out | Browser | Passed |

The automated tests use an in-memory database and replaced services. **They do not prove live orders or the live Razorpay, FCM, email, SMS or Instagram connections.**

## Written but not run

**Firestore rules tests** need Java for the emulator, which is not installed. With Java 21 or later, run `npm run test:rules` in `admin-panel`.

## Needs your accounts or phone

Tick each one after you have seen it work.

- [ ] Customer and dealer registration and login after deploying the new rules
- [ ] An existing customer can still log in
- [x] Pending dealer is blocked; approving in the admin panel opens the catalog without a restart (owner, 26 December)
- [ ] Rejected dealer sees the reason
- [ ] Every product has a matching image (admin > Products shows how many are missing)
- [ ] Zoom, dark mode, search and categories
- [ ] Map: search, my location, tap to pin, address filled in
- [x] COD order appears in the admin panel without refreshing (owner, 26 December; order AQP-DLNV9X4GVF, same ID confirmed in Firestore)
- [x] Admin status change appears in the app (owner, 26 December; cancelling also restored the stock)
- [ ] Double-tapping Place Order creates one order
- [ ] BLOCKED, no test keys (Razorpay requires PAN verification). Razorpay success: Visa test card 4100 2800 0000 1007, any future expiry and CVV, any 4 to 10 digit OTP
- [ ] BLOCKED, same reason. Razorpay failure: OTP shorter than 4 digits. The order must stay unpaid
- [x] Dealer bulk order (owner, 26 December; AQP-8VR2YCQH6H, 5 units at the wholesale price, confirmed in Firestore)
- [ ] Dealer order of fewer than 5 units is refused
- [x] Service booking (owner, 26 December; SRV-ZFFD6Q95X9, confirmed in Firestore)
- [ ] Service status change appears in the app (the saved booking was still Requested when checked)
- [ ] A customer login on the admin panel shows Access denied
- [ ] Push on the APK with the app open, in the background and closed
- [ ] Email and SMS actually arrive
- [ ] n8n test run, scheduled run and Instagram post
