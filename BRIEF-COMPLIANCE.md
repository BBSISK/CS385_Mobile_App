# MintedMU: how we meet the CS385 project brief

This note is for the lecturer marking our CS385 group project. It goes through the brief (Lecture 21, "Final Project Update") point by point and says where each requirement is met in our code. The full project README (`README.md`) has the wider detail on design, data model and carbon method.

**MintedMU** is a free swap marketplace for Maynooth University students, built for the module theme "A sustainable environment". Students list things they no longer need under four headings (Clothes, Accessories, Electrical, Books), other students request them, and when a swap is completed both students earn carbon points for the CO₂e saved by reuse.

---

## 1. Getting the app started (the notes the brief asks for)

The brief asks us to leave a note on anything needed to start or use the app, sample login details, and any library that may cause difficulty. Here they are.

### Run it

`node_modules` is **not** in the ZIP, as the brief asks. From the project folder:

```bash
npm install
npx expo start          # then press w for the web version, or scan the QR code with Expo Go
```

- **Quickest way to look at it:** press `w` to open it in a browser (React Native Web). No phone needed.
- **On a phone:** install **Expo Go**, updated to support **Expo SDK 58**. An older Expo Go shows a loading circle, then "Something went wrong".
- **On eduroam** (it blocks phone-to-laptop connections): `npx expo start -c --tunnel ngrok`.
- **Live web version:** https://mintedmu.onrender.com (the free Render tier can take up to a minute to wake up on the first visit).

### Logging in (sample users)

The app runs in one of two modes:

| Mode                                | When                                                                                     | How to log in                                                                                                                                             |
| ----------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Demo mode** (in-memory data)      | Straight from the ZIP: no `.env.local` file. A yellow notice on the login screen says so | **Any email and any password** signs you in as the demo student `@username123`                                                                            |
| **Firebase mode** (live cloud data) | The live web version, or a copy run with our `.env.local`                                | Sample students: `aoife.seed@mintedmu.test`, `cian.seed@mintedmu.test`, `niamh.seed@mintedmu.test`, `oisin.seed@mintedmu.test`, password `MintedMU-demo1` |

To see a full swap between two people in Firebase mode, log in as one sample student in one browser window and another sample student in a private window.

### Libraries worth knowing about

- **Expo SDK 58 / React Native 0.88** with **Expo Router**. Use `npx expo install` (not `npm install <pkg>`) if a package ever needs adding, so the versions match the SDK.
- **React Native Paper** (Material 3 UI kit) and **expo-image-picker** (photos for a listing; on the web it opens a file chooser).
- **firebase** (Auth, Firestore, Storage, Functions). It is only loaded in Firebase mode, so demo mode works without any keys.
- The **`functions/`** folder holds our two Cloud Functions (`clothingFactor` and `adminOverview`). It is deployed to Firebase separately and is not part of the app; it has its own `package.json`. In demo mode the live check shows the app's built-in figure instead.
- `npm install` runs **Husky** to set up git hooks. In a folder without `.git` it prints a warning; this is harmless.

---

## 2. The minimum three functionalities (25%)

The brief lists the kinds of things that count as a functionality. MintedMU delivers the following, all working.

| Brief example                                                | What MintedMU does                                                                                                                                                                                                                                                                                                                                                                                                                                    | Where in the code                                                                                                                                             |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Read from a database**                                     | Listings, swaps and completed exchanges are read from **Cloud Firestore** with live listeners, so a new listing or a swap update appears on every open screen without a refresh. Listings come back newest first. We also write to it: new listings, edits, swap requests and confirmations. Photos are stored in **Cloud Storage**.                                                                                                                  | `src/backend/firebase/index.ts` (`onSnapshot`, `orderBy('createdAt', 'desc')`, `addDoc`), used through the hooks in `src/api/items.ts` and `src/api/swaps.ts` |
| **Read from an API**                                         | The app reads the current UK government clothing emission factor from the **Climatiq** carbon API. It calls our own Firebase **Cloud Function**, which holds the secret API key, caches the answer for a day and falls back safely, and the result is shown as a live check on the How carbon credits work screen. Accounts also use the **Firebase Authentication** API (sign up, log in, sign out, password reset email).                           | `functions/src/index.ts`, `functions/src/climatiq.ts`, `src/api/carbon.ts` (`useLiveClothingFactor`), `src/components/LiveFactorCard.tsx`, `src/api/auth.ts`  |
| **Use conditional rendering**                                | Used throughout. The item screen shows different controls to the owner (Edit, accept or decline a request) and to other students (Request, then the swap's live status). Size is only asked for Clothes. A listing can only be edited until it is swapped. Swapped items disappear from Home. Signed-out students are sent to Log in. The login screen shows a notice when running on demo data. The Admin menu and dashboard appear only for admins. | `src/app/item/[id].tsx`, `src/components/ListingForm.tsx`, `src/components/SwapCard.tsx`, `src/app/index.tsx`, `src/app/_layout.tsx`, `src/app/login.tsx`     |
| **Project-specific sorting and filtering**                   | Home has a search box and filter chips (All, Clothes, Accessories, Electrical, Books) and hides items already swapped. Browse groups item types by heading, and each type has its own searchable list. Wardrobe filters your swaps into Upcoming, Requests and History, and puts requests for your own items first.                                                                                                                                   | `src/app/index.tsx`, `src/app/browse.tsx`, `src/app/category/[name].tsx`, `src/app/wardrobe.tsx`                                                              |
| **A selection of user interface elements**                   | Search bars, text inputs with validation messages, buttons, chips, radio buttons, pop-up menus, a switch, cards, avatars, a snackbar, top tabs, a bottom tab bar, a side drawer and a photo picker (up to 3 photos per listing).                                                                                                                                                                                                                      | `src/components/ListingForm.tsx`, `src/components/PhotoPicker.tsx`, `src/components/NavDrawer.tsx`, `src/app/settings.tsx`, `src/app/_layout.tsx`             |
| **Read from an external JSON source** (partly, see the note) | Our demo students, listings and swaps are kept in a JSON file that a seed script loads into Firestore, so the app then reads them like any other data.                                                                                                                                                                                                                                                                                                | `scripts/seed/seed-data.json`, `scripts/seed/seed-firebase.mjs`                                                                                               |

**A note on the last row:** the running app does not fetch an external JSON file itself. The seed JSON is loaded into Firestore by a script, not by the app. We count the first five rows as our functionalities; the last row is supporting work. The app's live call to an outside service is the Climatiq API in the second row: the Cloud Function is deployed (Firebase project `mintedmu`, region europe-west1) and the live check works on the web version.

### Project-specific functionality: carbon credits

On top of the brief's examples, the app works out the carbon saving of each swap. Every item type has a typical weight and a UK government (DESNZ 2026) material factor, and the saving is `weight × factor × 0.646` (WRAP's rate at which second-hand replaces buying new). The estimate is shown live while you list an item and on each item page, and both students' Profile totals and the campus total in About add up their completed swaps. The method is explained in the app under ☰ → How carbon credits work. Code: `src/lib/carbon.ts`, `src/lib/ledger.ts`, `src/components/CarbonImpact.tsx`.

### Admin dashboard

Admins get an extra **Admin dashboard** in the side menu (☰ → Admin). It shows campus totals (credits issued, users, recent sign-ins, completed swaps, kg CO₂e saved, open requests, active listings), then searchable lists of every user with their points, every credit issued, every swap and every listing. It is read-only.

It is **deployed and live** on the Firebase project `mintedmu` (region europe-west1) since 11 December 2026, and the team lead's account is an admin.

Admins are marked with an `admin` custom claim on their Firebase Authentication account, which only our `npm run admin` script (Firebase Admin SDK) can set, so a student cannot make themselves an admin. The data comes from a second Cloud Function, `adminOverview`, which checks that claim on the server before it reads anything; students are refused even if they find the screen. The points use the same tested ledger rules as Profile, so an admin sees exactly the numbers students see.

To add an admin: the person signs up in the app, then a team member with the Firebase service-account key runs `npm run admin -- --add their.email@mumail.ie`, and the person reloads the app. `npm run admin -- --list` shows the admins and `--remove` takes the role away.

Code: `functions/src/adminOverview.ts`, `src/lib/admin.ts`, `src/api/admin.ts`, `src/app/admin.tsx`, `scripts/admin/set-admin.mjs`.

---

## 3. A working application, and how the functionalities blend together

The functionalities are not separate demos: they are the steps of one swap.

```
Sign up / log in (Auth API)
  → List an item with photos and a live carbon estimate (UI elements, database write, Storage)
  → Another student finds it with search and filters (sorting and filtering, database read)
  → They request it; the owner accepts or declines (conditional rendering by role and status)
  → They meet at the pickup point and both confirm the hand-over
  → Swap completed: carbon points to both students, item leaves the marketplace (Profile and About totals)
```

The swap rules (who may do what, and when) are pure functions in `src/lib/swaps.ts`, and the same rules are enforced on the server by `firestore.rules`, so points are awarded once only and each student can only confirm for themselves.

**Evidence that it works**, as of this note:

- `npm test`: **208 tests in 24 suites, all passing**, including a full two-person swap from request to points (`src/__tests__/swapFlow.test.tsx`).
- `npm run typecheck` (TypeScript strict mode) and `npm run lint` (ESLint): both pass with no errors.
- GitHub Actions runs all of the above on every pull request (`.github/workflows/ci.yml`).

---

## 4. Screencast video (5%)

Our screencast runs **4 minutes 47 seconds** (16 MB, 1080p) and follows one swap from sign-up to carbon points, then shows the admin dashboard, with spoken commentary from members of the team. It shows two students side by side: Aoife (giving an item) and Cian (receiving it), and in scene 9 Niamh, an admin. Each scene has an on-screen panel that names the part of the brief it shows and how the code does it. The background music was generated for the video and is royalty-free. Accounts of other students are hidden or blurred.

**File:** `docs/video/MintedMU-screencast.mp4` in this repository. It is also uploaded separately to Moodle.

| Time | Scene                               | Functionality shown                                                |
| ---- | ----------------------------------- | ------------------------------------------------------------------ |
| 0:00 | Overview and stack                  | The app, its theme and the technology                              |
| 0:17 | Sign up and log in                  | Firebase Authentication API; form checks; conditional rendering    |
| 0:41 | Search and filter                   | Read from Cloud Firestore; sorting and filtering                   |
| 1:05 | Browse and item detail              | UI elements; project-specific carbon calculation                   |
| 1:30 | Request and accept                  | Live database reads and writes; screens change by role             |
| 2:00 | Hand-over and carbon points         | How the functionalities blend together                             |
| 2:30 | List an item                        | UI elements; conditional form; database write                      |
| 3:10 | Carbon credits and the Climatiq API | Read from an API through our Firebase Cloud Function               |
| 3:40 | Admin dashboard                     | Read from an API (`adminOverview`); sorting and filtering; by role |
| 4:25 | About and wrap-up                   | Campus impact totals                                               |

We also made a **30-second teaser** (`docs/video/MintedMU-teaser-30s.mp4`, vertical 1080×1920, 9 MB, with music, no commentary) for social media. The web version plays it once to a new visitor as an intro. It is extra and not part of the graded screencast.

---

## 5. Delivery of project code (5%)

- **One ZIP on Moodle**, with all source code and without `node_modules`. Our GitHub repository is https://github.com/BBSISK/CS385_Mobile_App.
- **Well organised.** Screens live in `src/app` (one file per screen, Expo Router), shared UI in `src/components`, data hooks in `src/api`, the backend behind one interface in `src/backend`, and the app's rules as pure, tested functions in `src/lib`. Tests sit next to the code they test, in `__tests__` folders. The full layout is in `README.md` under "Project structure".
- **Commented.** Our Definition of Done asks for a doc comment on every exported component, hook and function, and "why" comments on non-obvious logic. The core of the app (`src/lib`, `src/api`, `src/backend` and the screens) follows this.
- **Supporting documents** in `docs/`: backend setup, how carbon credits are calculated and their sources, image credits for the stock photos, and the web deploy. `docs/video/` holds the screencast and the 30-second teaser.

---

## 6. Project engagement (10%)

This is graded individually from lab attendance. To support it, each member's work can be traced: every task is a Jira ticket in the **CS385** space, and the ticket key is in the branch name, commit messages and pull request title (for example `CS385-81-signup-screen`). `main` is protected, so every change went through a pull request reviewed and approved by a teammate. We worked in one-week sprints with planning, stand-ups and a review each week.

| Member        | Role                |
| ------------- | ------------------- |
| Barry Sisk    | Lead / Scrum Master |
| Aisha Hussein | QA Admin            |
| Sean Keane    | Front End Wireframe |
| Adam O'Keeffe | Back End            |

---

## 7. What is not finished (so it is clear when marking)

We would rather say this here than have it found:

- **Demo data only:** the Notifications, Reviews and Liked tabs show sample data, and Messages is a placeholder.
- **Not built:** the Maynooth-email-only sign-up check, and saving the Settings screen. The admin dashboard shows data but has no moderation tools (it cannot remove a listing or block a user).

---

## Submission checklist

Deadline: **22 December 2026, 12:00 (Maynooth time)**, submitted by one nominated group member.

- [ ] Submission 1: source code in **one ZIP** on Moodle, without `node_modules`, including this file
- [ ] Submission 2: screencast video on Moodle: `docs/video/MintedMU-screencast.mp4` (4:47, 16 MB, so within 3 to 5 minutes and under 100 MB)
