# Recording plan: target 2:40, maximum 3:00

The PDF asks for the phone, admin panel and Firestore side by side, with **no cuts or speed-up in the sync segment**. Record one continuous take.

This script uses only features that have worked live. The push line is conditional: use it only if a push arrived on your phone.

## Before recording

- Use the APK, not Expo Go. Keep one customer logged in, with phone and address saved in the profile.
- PC screen: [live admin](https://aquapure-admin-zeta.vercel.app) on **Orders** on the left, Firestore console on the `orders` collection on the right. Show the phone beside them (mirrored, or both filmed by a second camera).
- Keep one dealer **pending**, and know its login.
- Hide keys, tokens and personal messages. Turn on Do Not Disturb on the PC.

## Script

| Time | Show | Say |
|---|---|---|
| 0:00-0:12 | Phone, admin and Firestore together | "This is AquaPure: an Android app, a live admin panel on Vercel, and one Firebase database." |
| 0:12-0:35 | Scroll the catalog, search, filter by category, open a product | "The catalog has 60 water purifiers with AI-generated images, loaded live from Firestore." |
| 0:35-0:55 | Add to cart, checkout, Cash on Delivery | "The app sends only product IDs and quantities. The server sets prices and checks stock." |
| **0:55-1:20** | **Uncut.** Place the order. Order ID on the phone, the same ID in admin without a refresh, the same ID in Firestore. Hold each for 5 seconds | "The same order ID appears in all three, with no refresh." |
| 1:20-1:40 | Admin: change the order to Confirmed. Phone: new status | "The status change reaches the customer live." If push worked: "and as a push notification." |
| 1:40-2:10 | Phone: log in as the pending dealer. Admin: Approve. Phone: wholesale catalog opens. Place a 5-unit order | "Dealers get wholesale prices only after approval, with a minimum of 5 units." |
| 2:10-2:22 | Admin: Service page with a booking made from the app | "Service bookings arrive the same way." |
| 2:22-2:40 | The n8n workflow, or its file in GitHub | "The daily Instagram workflow is built, but it hasn't published yet: its access token is pending. Razorpay is integrated, but its sign-up needs PAN verification, so today's orders use Cash on Delivery." |

Running late? Cut the search and filter part, never the sync segment.

## Questions to be ready for

- **Why does the app not write orders itself?** A modified app could change prices. The server reads prices from Firestore.
- **How are duplicate orders prevented?** The same user and request ID always give the same order ID, checked inside a transaction.
- **How does live sync work?** Firestore `onSnapshot` listeners in both apps.
- **Who can be an admin?** Only accounts given a custom claim through the Admin SDK.
