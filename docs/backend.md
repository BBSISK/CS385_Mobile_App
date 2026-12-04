# Backend: Supabase is the target, Firebase is interim

**Supabase is MintedMU's intended backend.** Firebase is an interim backend so the team can build and demo real features while the Supabase project is set up. The app is built so moving to Supabase changes one folder and one setting.

One setting picks the backend:

| `EXPO_PUBLIC_BACKEND` | What runs                                                       | Use it for                                    |
| --------------------- | --------------------------------------------------------------- | --------------------------------------------- |
| `supabase`            | **The intended backend.** Slot in place, to be built (CS385-66) | The final app                                 |
| `firebase`            | Firebase Auth + Firestore + Storage                             | Interim: development and demos until Supabase |
| _(not set)_ or `mock` | In-memory demo data, signed in as `username123`                 | Tests, quick UI work, demos with no internet  |

## How it's built so we can switch

```
screens (src/app)            only call hooks: useItems, addItem, useAuth, useCarbonSummary
   │
hooks (src/api)              backend-neutral; the ledger maths lives in src/lib/ledger.ts
   │
Backend interface            src/backend/types.ts: auth, items, photos, exchanges
   │
   ├── src/backend/mock.ts
   ├── src/backend/firebase/   the only code that imports the Firebase SDK
   └── src/backend/supabase/   to be written
```

Rules that keep the switch cheap:

1. **Screens never import a backend.** If a screen needs new data, add a method to `Backend` in `types.ts`, then implement it in each backend.
2. **Backends return app types** (`Item`, `AppUser`, `CompletedExchange`), never Firestore documents or Supabase rows. Convert field names inside the backend.
3. **Reads are subscriptions.** Each `subscribe` sends the current data straight away and again on every change. Firestore's `onSnapshot` does this; Supabase can use a query plus a realtime channel.
4. **Errors are `BackendError`s** with a message a student can read. Each backend maps its own error codes (see `friendlyMessages` in `firebase/index.ts`).
5. **Points are worked out in one place.** Backends only store completed exchanges; `src/lib/ledger.ts` decides who earns what. The numbers are identical on every backend.

`src/backend/__tests__/contract.test.ts` checks these rules against the mock. A new backend should pass the same checks.

## Setting up the interim Firebase backend (about 15 minutes)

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

| Collection            | Document fields                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------ |
| `items/{auto id}`     | every `Item` field except `id` and `uploaded`, plus `ownerId` (Auth uid) and `createdAt` (server time) |
| `exchanges/{auto id}` | `CompletedExchange` fields (see `src/lib/ledger.ts`)                                                   |

## Building the Supabase backend (the target)

Fill in `src/backend/supabase/index.ts`. The comments there list which Supabase call matches each method. Then set `EXPO_PUBLIC_BACKEND=supabase`. Nothing in `src/app` or `src/api` changes.

| Backend method        | Firebase                                           | Supabase                                                          |
| --------------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| `auth.signIn`         | `signInWithEmailAndPassword`                       | `supabase.auth.signInWithPassword`                                |
| `auth.signUp`         | `createUserWithEmailAndPassword`                   | `supabase.auth.signUp`                                            |
| `auth.onAuthChange`   | `onAuthStateChanged`                               | `supabase.auth.onAuthStateChange`                                 |
| `auth.resetPassword`  | `sendPasswordResetEmail`                           | `supabase.auth.resetPasswordForEmail` + a page to set the new one |
| `items.subscribe`     | `onSnapshot(query(items, orderBy createdAt desc))` | `select * from items order by created_at desc` + realtime channel |
| `items.create`        | `addDoc(items, …)`                                 | `insert into items … returning *`                                 |
| `photos.upload`       | `uploadBytes` + `getDownloadURL`                   | `storage.from('item-photos').upload` + `getPublicUrl`             |
| `exchanges.subscribe` | `onSnapshot(exchanges)`                            | `select * from exchanges` + realtime channel                      |
| Security              | `firestore.rules`                                  | Row Level Security policies with the same meaning                 |

Moving existing data is a one-off export from Firestore and import into Postgres. Users have to reset their passwords, because Firebase password hashes don't carry over without extra work.
