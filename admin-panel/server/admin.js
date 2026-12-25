import { FieldValue } from 'firebase-admin/firestore';
import { HttpError } from './errors.js';
import * as validate from './validate.js';

export async function setDealerStatus(db, uid, status, reason) {
  if (!['approved', 'rejected'].includes(status)) throw new HttpError(400, 'invalid-input', 'Unknown dealer status.');
  const ref = db.collection('users').doc(validate.docId(uid, 'dealer'));
  return db.runTransaction(async (tx) => {
    const dealer = (await tx.get(ref)).data();
    if (dealer?.role !== 'dealer') throw new HttpError(404, 'not-found', 'Dealer not found.');
    const changes = {
      status,
      rejectionReason: status === 'rejected' && reason ? validate.text(reason, 'Reason', { max: 300 }) : null,
      reviewedAt: FieldValue.serverTimestamp(),
    };
    tx.update(ref, changes);
    return { ...dealer, ...changes };
  });
}

// Only prices and stock are editable, so images and catalog text stay intact.
export async function updateInventory(db, productId, input) {
  const { price, wholesalePrice, stock } = input;
  const money = (value) => Number.isInteger(value) && value > 0 && value <= 1_000_000;
  if (!money(price) || !money(wholesalePrice)) throw new HttpError(400, 'invalid-input', 'Enter prices as whole rupees.');
  if (wholesalePrice >= price) throw new HttpError(400, 'invalid-input', 'The wholesale price must be lower than the retail price.');
  if (!Number.isInteger(stock) || stock < 0 || stock > 100_000) throw new HttpError(400, 'invalid-input', 'Enter a valid stock quantity.');
  const ref = db.collection('products').doc(validate.docId(productId, 'product'));
  if (!(await ref.get()).exists) throw new HttpError(404, 'not-found', 'Product not found.');
  await ref.update({ price, wholesalePrice, stock });
  return { productId, price, wholesalePrice, stock };
}
