// scripts/admin/set-admin.mjs
/**
 * Makes an account a MintedMU admin (or takes it away), by setting the `admin` custom claim
 * on its Firebase Auth account. Only this script can do it: the app can't set claims, so a
 * student can't make themselves an admin.
 *
 *   npm run admin -- --list                        show who is an admin now
 *   npm run admin -- --add you@mumail.ie           make that account an admin
 *   npm run admin -- --remove you@mumail.ie        take admin away again
 *
 * It only changes the claim on the account named. It reads and writes no Firestore data.
 * Uses the same service-account key as the seed script: firebase-admin-key.json next to
 * package.json (in .gitignore; see docs/backend.md). The person must sign out and in again,
 * or just reopen the menu, for the app to see the change.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cert, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const here = dirname(fileURLToPath(import.meta.url));
const KEY_FILE = join(here, '..', '..', 'firebase-admin-key.json');

const [command, email] = process.argv.slice(2);
const usage = 'Usage: npm run admin -- --list | --add <email> | --remove <email>';

if (!['--list', '--add', '--remove'].includes(command) || (command !== '--list' && !email)) {
  console.error(usage);
  process.exit(1);
}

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

if (command === '--list') {
  const admins = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    admins.push(...page.users.filter((u) => u.customClaims?.admin === true));
    pageToken = page.pageToken;
  } while (pageToken);
  console.log(admins.length ? admins.map((u) => `  ${u.email}`).join('\n') : '  (no admins)');
} else {
  const user = await auth.getUserByEmail(email).catch(() => null);
  if (!user) {
    console.error(`No account with the email ${email}. Sign up in the app first.`);
    process.exit(1);
  }
  // Keep any other claims the account has.
  const claims = { ...(user.customClaims ?? {}) };
  if (command === '--add') claims.admin = true;
  else delete claims.admin;
  await auth.setCustomUserClaims(user.uid, claims);
  console.log(`${email} is ${command === '--add' ? 'now an admin' : 'no longer an admin'}.`);
}
