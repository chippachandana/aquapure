// Gives an EXISTING Firebase account admin access. Create the account first in
// Firebase console > Authentication > Add user, so no password passes through here.
// Usage: node scripts/setAdmin.cjs admin@example.com        Remove: add --remove
const path = require('path');
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email?.includes('@')) throw new Error('Usage: node scripts/setAdmin.cjs admin@example.com');
  const serviceAccount = require(path.join(__dirname, '../../serviceAccountKey.json'));
  if (serviceAccount.project_id !== 'aquapure-435fd') throw new Error('Incorrect Firebase project key');
  initializeApp({ credential: cert(serviceAccount) });

  const user = await getAuth().getUserByEmail(email);
  const profile = await getFirestore().collection('users').doc(user.uid).get();
  if (profile.exists) throw new Error(`This is a ${profile.data().role} account. Use a separate account for the admin.`);

  const admin = flag !== '--remove';
  const { admin: _previous, ...claims } = user.customClaims || {};
  await getAuth().setCustomUserClaims(user.uid, admin ? { ...claims, admin: true } : claims);
  if (!admin) await getAuth().revokeRefreshTokens(user.uid);
  console.log(`${admin ? 'Admin access granted to' : 'Admin access removed from'} ${email}. Sign out and in again to apply it.`);
}

main().catch((error) => {
  console.error('Failed:', error.message);
  process.exitCode = 1;
});
