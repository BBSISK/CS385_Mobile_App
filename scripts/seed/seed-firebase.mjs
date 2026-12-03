// scripts/seed/seed-firebase.mjs
/**
 * Fills the Firebase project with demo data: 4 demo students, 12 listings with photos, and
 * 4 completed swaps (so Profile shows real points).
 *
 *   npm run seed                              add or refresh the demo data
 *   npm run seed -- --me you@example.com      also give YOUR account 2 listings and 2 swaps
 *   npm run seed -- --reset                   remove all demo data again
 *
 * It uses the Firebase Admin SDK with a service-account key, which can write anything, so
 * it can add swaps that the app's security rules don't allow. Keep the key out of git:
 * firebase-admin-key.json is in .gitignore. Running it twice is safe: demo documents have
 * fixed ids (seed-…) and are overwritten, not duplicated.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const here = dirname(fileURLToPath(import.meta.url));
const KEY_FILE = join(here, '..', '..', 'firebase-admin-key.json');
const DEMO_PASSWORD = 'MintedMU-demo1';

const args = process.argv.slice(2);
const reset = args.includes('--reset');
const meIndex = args.indexOf('--me');
const myEmail = meIndex >= 0 ? args[meIndex + 1] : undefined;

if (!existsSync(KEY_FILE)) {
  console.error(
    'Missing firebase-admin-key.json in the project folder.\n' +
      'Firebase console → Project settings → Service accounts → Generate new private key,\n' +
      'then save the file as firebase-admin-key.json next to package.json. See docs/backend.md.',
  );
  process.exit(1);
}

initializeApp({ credential: cert(JSON.parse(readFileSync(KEY_FILE, 'utf8'))) });
const auth = getAuth();
const db = getFirestore();
const { users, items, exchanges } = JSON.parse(readFileSync(join(here, 'seed-data.json'), 'utf8'));

const hoursAgo = (h) => Timestamp.fromMillis(Date.now() - h * 3600_000);
const toIso = (days) => new Date(Date.now() - days * 86400_000).toISOString();

async function removeDemoData() {
  for (const name of ['items', 'exchanges']) {
    const snap = await db.collection(name).where('seed', '==', true).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
    console.log(`Removed ${snap.size} demo ${name}`);
  }
  for (const u of users) {
    await auth.deleteUser(u.uid).catch(() => {}); // already gone is fine
  }
  console.log(`Removed ${users.length} demo students`);
}

async function addDemoStudents() {
  for (const u of users) {
    try {
      await auth.getUser(u.uid);
    } catch {
      await auth.createUser({ uid: u.uid, email: u.email, password: DEMO_PASSWORD });
    }
  }
  console.log(`Demo students ready (password for all: ${DEMO_PASSWORD})`);
  users.forEach((u) => console.log(`  ${u.email}`));
}

/** With --me: your account owns one active and one given-away listing, and gets 2 swaps. */
async function includeMe(email) {
  const me = await auth.getUserByEmail(email).catch(() => null);
  if (!me) {
    console.error(`No account with ${email}. Create it in the app first, then run again.`);
    process.exit(1);
  }
  const mine = ['seed-item-2', 'seed-item-6'];
  for (const item of items) {
    if (mine.includes(item.id)) {
      item.ownerId = me.uid;
      item.ownerName = email.split('@')[0];
    }
  }
  for (const ex of exchanges) {
    if (mine.includes(ex.item)) ex.giver = me.uid;
  }
  exchanges.push({ item: 'seed-item-12', giver: 'seed-oisin', receiver: me.uid, daysAgo: 1 });
  items.find((i) => i.id === 'seed-item-12').status = 'Completed';
  console.log(`Including ${email}: 2 listings, 1 swap given, 1 swap received`);
}

async function addDemoData() {
  // Clear old demo swaps first, so a run without --me drops the ones a --me run added.
  const old = await db.collection('exchanges').where('seed', '==', true).get();
  const batch = db.batch();
  old.docs.forEach((d) => batch.delete(d.ref));
  for (const { id, hoursAgo: h, ...item } of items) {
    batch.set(db.collection('items').doc(id), { ...item, seed: true, createdAt: hoursAgo(h) });
  }
  for (const ex of exchanges) {
    const item = items.find((i) => i.id === ex.item);
    batch.set(db.collection('exchanges').doc(`seed-ex-${ex.item}`), {
      itemId: ex.item,
      giverId: ex.giver,
      receiverId: ex.receiver,
      subcategory: item.subcategory,
      completedAt: toIso(ex.daysAgo),
      seed: true,
    });
  }
  await batch.commit();
  console.log(`Wrote ${items.length} listings and ${exchanges.length} completed swaps`);
}

if (reset) {
  await removeDemoData();
} else {
  await addDemoStudents();
  if (myEmail) await includeMe(myEmail);
  await addDemoData();
  console.log('Done. The app updates by itself; reopen it if it was signed out.');
}
process.exit(0);
