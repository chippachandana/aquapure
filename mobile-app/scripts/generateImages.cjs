const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const path = require('path');

process.loadEnvFile(path.join(__dirname, '.env'));

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET;

const serviceAccount = require(
  path.join(__dirname, '../../serviceAccountKey.json')
);

initializeApp({
  credential: cert(serviceAccount),
});

const db = getFirestore();

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const colors = [
  'white and blue',
  'black and silver',
  'white and grey',
  'white and turquoise',
  'matte black',
  'white and gold',
  'silver and blue',
  'white and black',
  'dark navy and silver',
  'pearl white',
];

async function generateImage(product) {
  const number = Number(product.id.replace('WP', ''));
  const color = colors[(number - 1) % colors.length];

  const isPurifier = !['Dispenser', 'Pump', 'Filter', 'Spare Part'].includes(product.category);

  // Accessories are drawn from their own description so the image matches the name.
  const prompt = !isPurifier ? `
    Photorealistic professional e-commerce product photograph.
    ${product.description}
    Single complete product centered on a pure white background.
    Studio lighting, sharp focus, realistic materials.
    No people, no text, no captions, no watermark.
  ` : `
    Photorealistic professional e-commerce product photograph
    of a modern AquaPure ${product.category} drinking water purifier.
    Model: ${product.name}.
    Storage capacity: ${product.capacity}.
    Product color: ${color}.
    Realistic appliance body, water dispensing tap,
    elegant modern design, front three-quarter view.
    Single complete product centered on a pure white background.
    Studio lighting, sharp focus, realistic materials.
    No people, no advertisements, no extra objects,
    no captions, no watermark.
  `;

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        steps: 4,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Cloudflare error ${response.status}: ${await response.text()}`
    );
  }

  const result = await response.json();

  if (!result.result?.image) {
    throw new Error('Cloudflare did not return an image');
  }

  return Buffer.from(result.result.image, 'base64');
}

async function uploadImage(imageBuffer, productId) {
  const form = new FormData();

  form.append(
    'file',
    new Blob([imageBuffer], { type: 'image/jpeg' }),
    `${productId}.jpg`
  );

  form.append('upload_preset', UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: form,
    }
  );

  const result = await response.json();

  if (!response.ok || !result.secure_url) {
    throw new Error(
      result.error?.message || 'Cloudinary upload failed'
    );
  }

  return result.secure_url;
}

async function main() {
  if (!ACCOUNT_ID || !API_TOKEN || !CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error('Missing API credentials in scripts/.env');
  }

  const limit = Number(process.argv[2] || 1);

  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('Enter a valid positive product limit');
  }

  const snapshot = await db
    .collection('products')
    .orderBy('id')
    .get();

  const pending = snapshot.docs.filter(
    (document) => !document.data().image
  );

  console.log(`Total products: ${snapshot.size}`);
  console.log(`Already completed: ${snapshot.size - pending.length}`);
  console.log(`Pending images: ${pending.length}`);
  console.log(`Generating up to ${limit} images\n`);

  let completed = 0;

  for (const document of pending.slice(0, limit)) {
    const product = {
      ...document.data(),
      id: document.id,
    };

    try {
      console.log(`Generating: ${product.name}`);

      const image = await generateImage(product);

      console.log('Image generated successfully');

      const imageUrl = await uploadImage(image, product.id);

      console.log('Uploaded to Cloudinary');

      await document.ref.update({
        image: imageUrl,
        imageGenerated: true,
      });

      completed++;

      console.log(`SUCCESS: ${product.id}`);
      console.log(`Image URL: ${imageUrl}\n`);

      await delay(2000);

    } catch (error) {
      console.error(`Failed: ${product.id}`);
      console.error(error.message);
      console.log('Stopping. Run again to resume.');
      process.exitCode = 1;
      break;
    }
  }

  console.log(`\nImages completed in this run: ${completed}`);
  console.log(`Remaining images: ${pending.length - completed}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});