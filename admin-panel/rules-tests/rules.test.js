// Runs firestore.rules in the Firestore emulator (needs Java). See TESTING.md.
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';

let env;
const as = (uid, claims = {}) => env.authenticatedContext(uid, { email: `${uid}@example.com`, ...claims }).firestore();

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'aquapure-435fd',
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  });
});
after(() => env?.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users/ana'), { uid: 'ana', name: 'Ana', email: 'ana@example.com', role: 'customer', status: 'pending' });
    await setDoc(doc(db, 'users/dan'), { uid: 'dan', name: 'Dan', email: 'dan@example.com', role: 'dealer', status: 'pending' });
    await setDoc(doc(db, 'products/WP001'), { price: 100, stock: 5 });
    await setDoc(doc(db, 'orders/O1'), { customerId: 'ana', paymentStatus: 'pending', orderStatus: 'placed' });
    await setDoc(doc(db, 'serviceRequests/S1'), { customerId: 'ana', status: 'requested' });
    await setDoc(doc(db, 'notifications/N1'), { uid: 'ana', read: false, title: 'Hi' });
  });
});

const profile = (uid, extra) => ({ uid, name: 'New', email: `${uid}@example.com`, role: 'customer', status: 'active', createdAt: serverTimestamp(), ...extra });

test('registration', async () => {
  await assertSucceeds(setDoc(doc(as('c1'), 'users/c1'), profile('c1')));
  await assertSucceeds(setDoc(doc(as('d1'), 'users/d1'), profile('d1', { role: 'dealer', status: 'pending' })));
  await assertFails(setDoc(doc(as('d2'), 'users/d2'), profile('d2', { role: 'dealer', status: 'approved' })));
  await assertFails(setDoc(doc(as('a1'), 'users/a1'), profile('a1', { role: 'admin' })));
  await assertFails(setDoc(doc(as('x1'), 'users/other'), profile('other')));
});
test('profiles', async () => {
  await assertSucceeds(getDoc(doc(as('ana'), 'users/ana')));
  await assertFails(getDoc(doc(as('dan'), 'users/ana')));
  await assertSucceeds(updateDoc(doc(as('ana'), 'users/ana'), { name: 'Ana K', phone: '9876543210' }));
  await assertFails(updateDoc(doc(as('ana'), 'users/ana'), { role: 'admin' }));
  await assertFails(updateDoc(doc(as('dan'), 'users/dan'), { status: 'approved' }));
  await assertFails(deleteDoc(doc(as('ana'), 'users/ana')));
});
test('products are read-only and need a login', async () => {
  await assertSucceeds(getDoc(doc(as('ana'), 'products/WP001')));
  await assertFails(updateDoc(doc(as('ana'), 'products/WP001'), { stock: 999 }));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), 'products/WP001')));
});
test('orders and service requests', async () => {
  for (const [name, id] of [['orders', 'O1'], ['serviceRequests', 'S1']]) {
    await assertSucceeds(getDoc(doc(as('ana'), `${name}/${id}`)));
    await assertFails(getDoc(doc(as('dan'), `${name}/${id}`)));
    await assertSucceeds(getDocs(query(collection(as('ana'), name), where('customerId', '==', 'ana'))));
    await assertFails(getDocs(collection(as('ana'), name)));
    await assertFails(setDoc(doc(as('ana'), `${name}/new`), { customerId: 'ana' }));
    await assertSucceeds(getDocs(collection(as('boss', { admin: true }), name)));
  }
  await assertFails(updateDoc(doc(as('ana'), 'orders/O1'), { paymentStatus: 'paid' }));
});
test('notifications and push tokens', async () => {
  await assertSucceeds(updateDoc(doc(as('ana'), 'notifications/N1'), { read: true }));
  await assertFails(updateDoc(doc(as('ana'), 'notifications/N1'), { title: 'x' }));
  await assertFails(getDoc(doc(as('dan'), 'notifications/N1')));
  const device = { token: 't', platform: 'android', updatedAt: serverTimestamp() };
  await assertSucceeds(setDoc(doc(as('ana'), 'users/ana/devices/d'), device));
  await assertFails(setDoc(doc(as('dan'), 'users/ana/devices/d'), device));
  await assertFails(getDoc(doc(as('ana'), 'users/ana/devices/d')));
});
