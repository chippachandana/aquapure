import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const load = (file) => import(`data:text/javascript,${encodeURIComponent(readFileSync(new URL(file, import.meta.url), 'utf8'))}`);
const { changeQuantity, setQuantity, summarizeCart } = await load('./cart.js');
const { addressErrors, cleanPhone, contactErrors } = await load('./validation.js');
const product = { id: 'A', name: 'A', price: 100, wholesalePrice: 80, stock: 12, minimumBulkQuantity: 5 };

test('retail quantities move by one and stop at stock', () => {
  assert.deepEqual(changeQuantity({}, product, 1, false), { A: 1 });
  assert.deepEqual(changeQuantity({ A: 12 }, product, 1, false), { A: 12 });
  assert.deepEqual(changeQuantity({ A: 1 }, product, -1, false), {});
});
test('dealer quantities start at the bulk minimum and drop out below it', () => {
  assert.deepEqual(changeQuantity({}, product, 1, true), { A: 5 });
  assert.deepEqual(changeQuantity({ A: 5 }, product, -1, true), {});
  assert.deepEqual(setQuantity({}, product, 3, true), { A: 5 });
  assert.deepEqual(setQuantity({}, product, 999, true), { A: 12 });
  assert.deepEqual(changeQuantity({}, { ...product, stock: 3 }, 1, true), {});
});
test('totals use the right price list and flag stock problems', () => {
  assert.equal(summarizeCart([product], { A: 5 }, true).total, 400);
  assert.equal(summarizeCart([product], { A: 5 }, false).total, 500);
  assert.equal(summarizeCart([{ ...product, stock: 2 }], { A: 5 }, false).valid, false);
  assert.equal(summarizeCart([product], {}, false).valid, false);
});
test('contact and address checks', () => {
  assert.equal(cleanPhone('+91 98765-43210'), '9876543210');
  assert.deepEqual(contactErrors({ name: 'Asha', email: 'a@b.co', phone: '9876543210' }), {});
  assert.ok(addressErrors({ line1: 'x', area: 'x', city: 'x', state: 'x', pincode: '012345' }).pincode);
});
