# Recording plan: target 2:40, maximum 3:00

The PDF asks for the phone, admin panel and Firestore side by side, and **no cuts or speed-up in the sync segment**. The safest choice is one continuous take.

## Before recording

- Use the APK, not Expo Go, so push works. Mirror the phone with scrcpy or similar.
- Left: phone. Middle: live Vercel admin on Orders. Right: Firestore console on `orders`.
- Save a delivery address and phone number in the customer profile.
- Register a dealer and leave it pending. Stay logged out of it.
- Have the scheduled n8n run and the Instagram post open in tabs.
- Hide keys, tokens and personal messages. Rehearse twice with a timer.

## Script

| Time | Show | Say |
|---|---|---|
| 0:00-0:10 | All three windows | "AquaPure: Android app, live admin panel and Firestore, all on one Firebase project." |
| 0:10-0:30 | Log in as customer, scroll, filter by category, open a product, zoom, dark mode | "80 products with AI images that match each name." |
| 0:30-0:45 | Add to cart, checkout, pick the address on the map | "The map uses OpenStreetMap, so there is no billing." |
| 0:45-1:05 | Pay with the Razorpay test card, success screen | "The server checks the signature before the order is marked paid." |
| **1:05-1:25** | **Uncut.** Order ID on the phone (5 s), same ID in admin without refresh (5 s), same ID in Firestore (5 s) | "Same order ID in all three, live." |
| 1:25-1:40 | Mark the order confirmed; phone updates; show push, email and SMS | "The status change reaches the customer immediately." |
| 1:40-2:10 | Approve the dealer, log in, wholesale prices, bulk order, order history | "Only approved dealers get wholesale prices, and the server enforces the 5-unit minimum." |
| 2:10-2:18 | Service booking in the service desk | "Service requests sync the same way." |
| 2:18-2:40 | n8n schedule trigger, past scheduled run, Instagram post with caption and hashtags | "This runs daily with no manual input." |

If time is short, drop the service booking. The PDF's recording table does not list it.

## Questions to be ready for

- **Why does the app not write orders itself?** A modified app could change prices. The server reads prices from Firestore.
- **How are duplicate orders prevented?** The same user and request ID always give the same order ID, checked inside a transaction.
- **How does live sync work?** Firestore `onSnapshot` listeners in both apps.
- **Who can be an admin?** Only accounts given a custom claim through the Admin SDK.
