const { initializeApp, cert } = require('firebase-admin/app');

const {
  getFirestore,
  FieldValue,
} = require('firebase-admin/firestore');

const path = require('path');

async function seedProducts() {
  try {
    const serviceAccount = require(
      path.join(__dirname, '../../serviceAccountKey.json')
    );

    if (serviceAccount.project_id !== 'aquapure-435fd') {
      throw new Error('Incorrect Firebase project key');
    }

    initializeApp({
      credential: cert(serviceAccount),
    });

    const db = getFirestore();

    const { products } = await import('../data/products.js');

    console.log(`Found ${products.length} products`);

    const batch = db.batch();

    for (const product of products) {
      const productRef = db.collection('products').doc(product.id);

      batch.set(productRef, {
        ...product,
        createdAt: FieldValue.serverTimestamp(),
      });

      console.log(`Preparing: ${product.id} - ${product.name}`);
    }

    await batch.commit();

    console.log('\nSUCCESS!');
    console.log(`${products.length} products uploaded to Firestore.`);

  } catch (error) {
    console.error('Upload failed:', error.message);
    process.exitCode = 1;
  }
}

seedProducts();