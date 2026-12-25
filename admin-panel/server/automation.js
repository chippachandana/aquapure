import { createHash, timingSafeEqual } from 'node:crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpError } from './errors.js';
import { docId, todayInIndia } from './validate.js';

const STALE_MS = 30 * 60 * 1000;
const digest = (value) => createHash('sha256').update(String(value)).digest();

export function requireAutomationKey(req) {
  const expected = process.env.AUTOMATION_KEY;
  if (!expected || expected.length < 24) throw new HttpError(503, 'server-not-configured', 'AUTOMATION_KEY is not configured.');
  if (!timingSafeEqual(digest(req.headers['x-automation-key'] || ''), digest(expected))) {
    throw new HttpError(401, 'unauthenticated', 'Invalid automation key.');
  }
}

// Never-posted products first, then the least recently posted, in a mixed order.
export function pickProduct(products, posts) {
  const lastPosted = new Map();
  for (const post of posts) {
    if (post.status !== 'published') continue;
    if ((lastPosted.get(post.productId) || '') < post.date) lastPosted.set(post.productId, post.date);
  }
  const key = (product) => `${lastPosted.get(product.id) || '0000-00-00'}|${digest(product.id).toString('hex')}`;
  return products
    .filter((product) => product.stock > 0)
    .sort((a, b) => (key(a) < key(b) ? -1 : 1))[0];
}

// One document per calendar day is the lock that prevents duplicate posts.
export async function claimDailyPost(db, { publish }, now = new Date()) {
  const date = todayInIndia(now);
  const postId = publish ? date : `dryrun-${now.getTime()}`;
  const ref = db.collection('instagramPosts').doc(postId);
  const [productSnap, postSnap] = await Promise.all([
    db.collection('products').get(), db.collection('instagramPosts').get(),
  ]);
  const products = productSnap.docs.map((doc) => ({ ...doc.data(), id: doc.id }));

  return db.runTransaction(async (tx) => {
    const existing = (await tx.get(ref)).data();
    if (existing) {
      const stale = existing.status === 'claimed' && now.getTime() - existing.claimedAt.toMillis() > STALE_MS;
      if (existing.status !== 'failed' && !stale) return { proceed: false, postId, status: existing.status };
    }
    const product = products.find((item) => item.id === existing?.productId)
      || pickProduct(products, postSnap.docs.map((doc) => doc.data()));
    if (!product) throw new HttpError(409, 'no-product', 'No product in stock to post.');
    tx.set(ref, {
      postId, date, productId: product.id, productName: product.name,
      dryRun: !publish, status: 'claimed',
      attempts: (existing?.attempts || 0) + 1,
      claimedAt: now, updatedAt: FieldValue.serverTimestamp(),
    });
    const { id, name, category, price, capacity, warranty, description } = product;
    return { proceed: true, postId, publish, product: { id, name, category, price, capacity, warranty, description } };
  });
}

// 'publishing' is written just before the Instagram publish call. A failure after
// that point may still have posted, so it needs review instead of a retry.
export async function reportDailyPost(db, body) {
  const allowed = ['publishing', 'published', 'failed', 'dry_run'];
  if (!allowed.includes(body.status)) throw new HttpError(400, 'invalid-input', 'Unknown post status.');
  const ref = db.collection('instagramPosts').doc(docId(body.postId, 'post'));
  return db.runTransaction(async (tx) => {
    const post = (await tx.get(ref)).data();
    if (!post) throw new HttpError(404, 'not-found', 'Post not found.');
    if (post.status === 'published') return { postId: body.postId, status: 'published' };
    const status = body.status === 'failed' && post.status === 'publishing' ? 'needs_review' : body.status;
    const changes = { status, updatedAt: FieldValue.serverTimestamp() };
    for (const field of ['caption', 'imageUrl', 'containerId', 'mediaId', 'permalink', 'error', 'executionId']) {
      if (body[field]) changes[field] = String(body[field]).slice(0, 2500);
    }
    tx.update(ref, changes);
    return { postId: body.postId, status };
  });
}
