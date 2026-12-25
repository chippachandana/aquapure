// Adds catalog products that are missing from Firestore. Existing documents are
// never written, so generated image URLs and stock are safe.
// Preview: node scripts/seedProducts.cjs        Write: node scripts/seedProducts.cjs --write
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

async function seedProducts() {
  const serviceAccount = require(path.join(__dirname, '../../serviceAccountKey.json'));
  if (serviceAccount.project_id !== 'aquapure-435fd') throw new Error('Incorrect Firebase project key');
  initializeApp({ credential: cert(serviceAccount) });

  const collection = getFirestore().collection('products');
  const { products } = await import('../data/products.js');
  const existing = await collection.get();
  const ids = new Set(existing.docs.map((doc) => doc.id));
  const missing = products.filter((product) => !ids.has(product.id));

  console.log(`In Firestore: ${existing.size}, with images: ${existing.docs.filter((doc) => doc.data().image).length}`);
  console.log(`Missing products: ${missing.length}`);
  missing.forEach((product) => console.log(`  ${product.id} ${product.name}`));
  if (!missing.length) return;
  if (!process.argv.includes('--write')) {
    console.log('\nNothing was written. Add --write to create the missing products.');
    return;
  }
  const batch = getFirestore().batch();
  // create() fails if the document exists, unlike set().
  missing.forEach((product) => batch.create(collection.doc(product.id), { ...product, createdAt: FieldValue.serverTimestamp() }));
  await batch.commit();
  console.log(`\nCreated ${missing.length} products.`);
}

seedProducts().catch((error) => {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
});
