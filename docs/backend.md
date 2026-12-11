# Backend: Firebase

MintedMU runs on **Firebase** (Auth, Cloud Firestore and Cloud Storage). The team decided on 10 December 2026 to keep Firebase as the only backend and drop the earlier Supabase plan.

One setting picks the backend:

| `EXPO_PUBLIC_BACKEND` | What runs                                       | Use it for                                   |
| --------------------- | ----------------------------------------------- | -------------------------------------------- |
| `firebase`            | Firebase Auth + Firestore + Storage             | The app, and the live web version            |
| _(not set)_ or `mock` | In-memory demo data, signed in as `username123` | Tests, quick UI work, demos with no internet |

## How it's built

```
screens (src/app)            only call hooks: useItems, addItem, useAuth, useCarbonSummary
   │
hooks (src/api)              backend-neutral; the ledger maths lives in src/lib/ledger.ts
   │
Backend interface            src/backend/types.ts: auth, items, photos, exchanges
   │
   ├── src/backend/mock.ts
   └── src/backend/firebase/   the only code that imports the Firebase SDK
```

Rules that keep the screens independent of Firebase (so the tests can run on the mock):

1. **Screens never import a backend.** If a screen needs new data, add a method to `Backend` in `types.ts`, then implement it in each backend.
2. **Backends return app types** (`Item`, `AppUser`, `CompletedExchange`), never Firestore documents. Convert field names inside the backend.
3. **Reads are subscriptions.** Each `subscribe` sends the current data straight away and again on every change. Firestore's `onSnapshot` does this.
4. **Errors are `BackendError`s** with a message a student can read. Each backend maps its own error codes (see `friendlyMessages` in `firebase/index.ts`).
5. **Points are worked out in one place.** Backends only store completed exchanges; `src/lib/ledger.ts` decides who earns what. The numbers are identical on every backend.

`src/backend/__tests__/contract.test.ts` checks these rules against the mock. A new backend should pass the same checks.

## Setting up the Firebase backend (about 15 minutes)

Auth and Firestore are free on the Spark plan. No card is needed.

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → **Create a project** → name it `mintedmu`. Google Analytics isn't needed.
2. **Build → Authentication → Get started → Email/Password → Enable → Save.**
3. **Build → Firestore Database → Create database.** Choose location **europe-west1 (Belgium)** and start in **production mode**.
4. **Firestore → Rules:** replace everything with the contents of `firestore.rules` from this repo, then **Publish**.
5. **Project settings (cog) → Your apps → Web (`</>`)** → nickname `mintedmu-app` → **Register app**. Don't tick Firebase Hosting. Copy the values from the `firebaseConfig` it shows.
6. In the project folder:

   ```bash
   cp .env.example .env.local
   ```

   Paste the values into `.env.local`. Leave `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` empty for now.

7. Restart Expo with the cache cleared:

   ```bash
   npx expo start -c --tunnel ngrok
   ```

8. In the app: the login screen appears. Tap **Create an account**, then enter your email and a password of 6 or more characters (twice) and tap **Create account**.

Each teammate needs the same `.env.local`. Share it privately, not through git: `.env*.local` is in `.gitignore`.

### Photos (optional, needs the Blaze plan)

Cloud Storage for Firebase only works on the pay-as-you-go **Blaze** plan. It has a free allowance, but Google asks for a card. Without it, items can still be listed without photos; the app refuses a listing with photos (with a clear message) rather than saving a photo address that only works on the phone that took it. It also does this if `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` is missing or empty, so check `.env.local` and Render have it set exactly once.

To turn photos on: upgrade to Blaze (set a budget alert of €1) → **Build → Storage → Get started** → paste `storage.rules` into the **Rules** tab → **Publish** → copy the bucket name (e.g. `mintedmu.firebasestorage.app`) into `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` → restart Expo with `-c`.

### The Climatiq Cloud Function (live carbon factor)

The "How carbon credits work" screen has a **Live check** card. The app calls our callable Cloud Function `clothingFactor` (`functions/src/index.ts`), which calls the Climatiq API with our secret key and returns the current UK government clothing factor. The key is a Firebase secret, so it is never inside the app.

```
App (LiveFactorCard) → useLiveClothingFactor() → backend.carbonFactors.clothing()
   → httpsCallable('clothingFactor', region europe-west1)
      → Cloud Function: signed in? → cached answer < 24 h old? → else ask Climatiq → save in carbonFactors/clothing
```

- **Only signed-in students** can call it, and Climatiq is asked **at most once a day** (the answer is cached in Firestore), so we stay far inside Climatiq's free plan.
- **If Climatiq fails**, the function returns its last good answer, or the app's built-in 22.31 if it has never had one. The card shows an error and a Retry button only if the function itself can't be reached.
- **Points never use the live number.** They use the fixed factors in `src/lib/carbon.ts`, so nobody's points change after a swap. The card says whether Climatiq's figure still matches ours.
- In demo mode (no Firebase) the card shows the built-in figure.

**Setting it up (once, about 10 minutes):**

1. The project must be on the **Blaze** plan (Cloud Functions need it, as photos do). Set a budget alert (for example €1). Normal use stays inside the free allowance.
2. Make a free Climatiq account at https://www.climatiq.io and create an API key.
3. Install the Firebase CLI and log in: `npm install -g firebase-tools`, then `firebase login`, then `firebase use <your-project-id>`.
4. Store the key as a secret: `firebase functions:secrets:set CLIMATIQ_API_KEY` (paste the key when asked).
5. Deploy: `npm ci --prefix functions`, then `firebase deploy --only functions,firestore:rules`.
6. Open ☰ → How carbon credits work in the app. The card should say "From the Climatiq API".

If the card says "isn't set up yet", the function hasn't been deployed to `europe-west1`. To see what Climatiq answered: `firebase functions:log`.

### Admin dashboard (the `adminOverview` Cloud Function)

**Deployed and live** on `mintedmu` (europe-west1) since 11 December 2026.

Admins see **☰ → Admin → Admin dashboard**: campus totals, then every user (with points), every credit issued, every swap and every listing. It only reads; nothing on it changes data.

```
App (src/app/admin.tsx) → useAdminSummary() → backend.admin.overview()
   → httpsCallable('adminOverview', region europe-west1)
      → Cloud Function: signed in? admin claim? → list Auth users + read items, swaps, exchanges
   → src/lib/admin.ts works out the totals with the same ledger rules as Profile
```

- **Who is an admin:** accounts with the `admin` custom claim on their Firebase Auth account. Only the Admin SDK can set claims, so the app can't, and a student can't make themselves one.
- **Why a Cloud Function:** the app can't list Auth accounts, and `firestore.rules` only lets a student read their own swaps. The function uses the Admin SDK, checks the claim first, and refuses everyone else (`permission-denied`). So `firestore.rules` doesn't change.
- In demo mode (no Firebase) the built-in demo student is the admin.

**Setting it up (once):**

1. Deploy the function: `npm ci --prefix functions`, then `firebase deploy --only functions:adminOverview`.
2. Make yourself an admin (uses `firebase-admin-key.json`, as the seed does; create the account in the app first):

   ```bash
   npm run admin -- --add you@mumail.ie
   npm run admin -- --list
   npm run admin -- --remove you@mumail.ie
   ```

3. Reload the app (or sign out and in). The Admin section appears at the bottom of the side menu.

To try it with no real data, run the emulators with a demo project: `firebase emulators:start --only auth,firestore,functions --project demo-mintedmu`.

### Demo data (seed script)

A new Firestore is empty. To fill it with 4 demo students, 12 listings with photos and 4 completed swaps:

1. Firebase console → **Project settings → Service accounts → Generate new private key**. Save the file in the project folder as `firebase-admin-key.json`. It's in `.gitignore`: never commit or share it, because it can do anything in the project.
2. Run one of:

   ```bash
   npm run seed
   npm run seed -- --me your.email@mumail.ie
   npm run seed -- --reset
   ```

   The first adds or refreshes the demo data. The second also gives your own account 2 listings and 2 swaps, so your Profile shows points (create the account in the app first). The third removes all demo data.

The demo students all use the password `MintedMU-demo1`: `aoife.seed@mintedmu.test`, `cian.seed@…`, `niamh.seed@…` and `oisin.seed@…`. Log in as one to see the app from another student's side. Demo documents are marked `seed: true` and have fixed ids, so running the script again overwrites them instead of adding copies.

### Swaps and points

A swap goes **requested → accepted → completed** (or declined / cancelled). The rules for each step are in `src/lib/swaps.ts`, and `firestore.rules` enforces the same steps on the server:

- Only the item's owner can accept or decline; either person can cancel before it's done.
- Each person can only tick their **own** "confirmed" box.
- When the second person confirms, one transaction marks the swap completed, writes `exchanges/{swap id}` and marks the item Completed. The rules only allow that exchange if the swap really is completed with both boxes ticked, and the fixed id means it can only be written once. So nobody can award themselves points.

**After pulling this change, paste the new `firestore.rules` into Firestore → Rules and publish**, or requests will fail with "permission denied".

To test both sides on one phone: request an item as yourself, sign out, log in as its owner (e.g. `aoife.seed@mintedmu.test` / `MintedMU-demo1`), accept and confirm in Wardrobe → Scheduled, then sign back in and confirm. In demo mode (no backend) you can do the same by logging in as `randomuser99@mumail.ie`.

### Carbon points on Firebase

Points come from documents in the `exchanges` collection. The rules stop the app from writing them, so nobody can award themselves points. Until the hand-over flow and a Cloud Function exist, add one by hand to test: **Firestore → Start collection → `exchanges`**, with these fields:

| Field         | Type   | Example                                              |
| ------------- | ------ | ---------------------------------------------------- |
| `itemId`      | string | the id of an item document                           |
| `giverId`     | string | the giver's **User UID** from Authentication → Users |
| `receiverId`  | string | the receiver's User UID                              |
| `subcategory` | string | `Outerwear`                                          |
| `completedAt` | string | `2026-12-01T12:00:00Z`                               |

Both people's Profile and side menu update straight away.

### Firestore layout

| Collection               | Document fields                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------ |
| `items/{auto id}`        | every `Item` field except `id` and `uploaded`, plus `ownerId` (Auth uid) and `createdAt` (server time) |
| `exchanges/{auto id}`    | `CompletedExchange` fields (see `src/lib/ledger.ts`)                                                   |
| `carbonFactors/clothing` | Climatiq's last answer, cached by the Cloud Function (the app can't read or write it)                  |
