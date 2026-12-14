# MintedMU: CS385 Student Marketplace

A free swap marketplace for Maynooth University students. Students give away things they no longer need to other students, and **earn carbon credits for every completed exchange**.

Items are listed under **four headings: Clothes, Accessories, Electrical and Books**. Furniture and kitchenware may follow.

Built for **CS385 Mobile Apps Development** (Maynooth University, 2026–27) under the module theme **"A sustainable environment"**.

**Live demo:** https://mintedmu.onrender.com (web build, redeployed on every merge to `main`).

![CI](https://github.com/BBSISK/CS385_Mobile_App/actions/workflows/ci.yml/badge.svg)

**Marking CS385?** [`BRIEF-COMPLIANCE.md`](BRIEF-COMPLIANCE.md) goes through the project brief requirement by requirement, with how to start the app and sample logins.

---

## Backend: Firebase

MintedMU runs on **Firebase**: Authentication for accounts (and the admin role), Cloud Firestore for listings, swaps and exchanges, Cloud Storage for photos, and two Cloud Functions (`clothingFactor` for the Climatiq API, `adminOverview` for the admin dashboard). (We first planned to move to Supabase, and on 10 December 2026 decided to stay on Firebase only.)

Screens never talk to Firebase directly: they use hooks in `src/api`, which talk to one `Backend` interface (`src/backend/types.ts`). That lets the tests and offline demos run on in-memory data:

| `EXPO_PUBLIC_BACKEND` | Backend                                              | Status                                     |
| --------------------- | ---------------------------------------------------- | ------------------------------------------ |
| `firebase`            | `src/backend/firebase/`: Auth, Firestore and Storage | ✅ Working (the app and the live web site) |
| _(not set)_           | `src/backend/mock.ts`: in-memory demo data           | ✅ Used by the tests and for offline demos |

The carbon and swap rules stay in shared tested code (`src/lib`), and `src/backend/__tests__/contract.test.ts` checks the rules every backend must follow. Setup is in `docs/backend.md`.

---

## Current status (12 December 2026, Sprint 8)

| Area                                                             | Status                                                      |
| ---------------------------------------------------------------- | ----------------------------------------------------------- |
| App shell and navigation (Home, Browse, List, Wardrobe, Profile) | ✅ Done                                                     |
| Side menu: Settings, Help & FAQ, About, How carbon credits work  | ✅ Done (Settings not saved yet)                            |
| Sign up, log in, sign out                                        | ✅ Done (Firebase)                                          |
| Forgot password (emailed reset link)                             | ✅ Done (CS385-73)                                          |
| Separate Create account screen (email, password, confirm)        | ✅ Done (CS385-81)                                          |
| List an item with photos and a live carbon estimate              | ✅ Done; photos upload to cloud storage                     |
| Live listings on Home and Browse; Wardrobe → My items            | ✅ Done                                                     |
| Edit your own listing (until it's swapped)                       | ✅ Done (CS385-70)                                          |
| Four headings: Clothes, Accessories, Electrical, Books           | ✅ Done (CS385-71), with official carbon factors for each   |
| Stock photo for every item type on Browse                        | ✅ Done (CS385-72), credits in `docs/image-credits.md`      |
| Web version on Render                                            | ✅ Live (CS385-69): https://mintedmu.onrender.com           |
| **Swap flow**: request → accept → both confirm → points          | ✅ Done (CS385-68), enforced by server-side security rules  |
| Carbon calculator and credit ledger rules                        | ✅ Done as tested pure functions (`src/lib`)                |
| Live clothing factor from the Climatiq API (Cloud Function)      | ✅ Deployed and live: Live check on How carbon credits work |
| Profile carbon totals from completed swaps                       | ✅ Done                                                     |
| Demo data seed script                                            | ✅ Done (`npm run seed`)                                    |
| Notifications, Likes, Reviews                                    | ⏳ Still demo data                                          |
| Messages                                                         | ⏳ Placeholder                                              |
| Maynooth-only sign-up (email domain check and verification)      | ⏳ Planned                                                  |
| Admin dashboard: users, credits issued, swaps, listings, totals  | ✅ Deployed and live (CS385-78): admins only, read-only     |
| Web intro: the 30 s teaser plays once for a new visitor          | ✅ Done: Skip, tap for sound; `?intro=1` replays it         |
| Tooling: ESLint, Prettier, Husky, Jest (208 tests), CI           | ✅ Done                                                     |
| Brief compliance note for the lecturer (`BRIEF-COMPLIANCE.md`)   | ✅ Done                                                     |
| Screencast video (4:47, narrated) and 30-second teaser           | ✅ Done (CS385-82): in `docs/video/`                        |

### Still to do (agreed 4 December 2026)

| Jira         | Task                                                                       | Owner |
| ------------ | -------------------------------------------------------------------------- | ----- |
| **CS385-74** | Message pop-up for both students when the donor accepts a request          | Seán  |
| **CS385-75** | User icons throughout the interface, visible on login                      | Seán  |
| **CS385-76** | Another eco level on the Dashboard at 5000 points                          | Aisha |
| **CS385-77** | Review colours and styling across the app and implement the changes        | Seán  |
| **CS385-78** | ✅ Done 11 Dec: admin account with reports on total credits (live)         | Aisha |
| **CS385-79** | After a completed swap, prompt both students to review and rate each other | Seán  |
| **CS385-80** | Guardrail against circular and duplicate swaps (stop gaming the points)    | Barry |
| **CS385-82** | ✅ Done 12 Dec: screencast video with commentary, plus a 30 s teaser       | Barry |

---

## Why it fits "A sustainable environment"

- **Reuse over buying new.** Every swap keeps an item in use and out of landfill.
- **Visible impact.** Each completed swap awards carbon points and an estimated kg CO₂e saved, shown to both students on their Profile.
- **Campus-wide picture.** Total swaps and CO₂e saved across the university are shown in the app (About) and on the admin dashboard.

---

## Features

| Screen             | File                                        | What it does                                                                                                                  | Status                                      |
| ------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **Log in**         | `src/app/login.tsx`                         | Log in or get a password reset email; signed-out students are sent here                                                       | Built                                       |
| **Create account** | `src/app/signup.tsx`                        | Separate sign-up screen: email, password and confirm password, checked before anything is sent                                | Built                                       |
| **Home**           | `src/app/index.tsx`                         | Search and filter chips (All, Clothes, Accessories, Electrical, Books) over live listings; swapped items are hidden           | Built                                       |
| **Browse**         | `src/app/browse.tsx`, `category/[name].tsx` | A section per heading with a photo tile for each type (e.g. Laptops, Textbooks), then a searchable list                       | Built                                       |
| **Item detail**    | `src/app/item/[id].tsx`                     | Photos, condition, size, owner, pickup, **carbon saving and points**; Request, then the swap's live status                    | Built                                       |
| **List (Upload)**  | `src/app/list.tsx`                          | Up to 3 photos, title, description, heading then type, condition, size (clothes only) and pickup, with a live carbon estimate | Built                                       |
| **Edit listing**   | `src/app/edit/[id].tsx`                     | The owner changes any detail or photo of their listing while it's still available                                             | Built                                       |
| **Wardrobe**       | `src/app/wardrobe.tsx`                      | My items (your own listings, tap to edit), Scheduled swaps (Upcoming, Requests, History), Messages                            | Built except Messages and Liked             |
| **Profile**        | `src/app/profile.tsx`                       | Dashboard (**carbon points**, items donated, **kg CO₂e saved**), Reviews, Notifications                                       | Points real; Reviews and Notifications demo |
| **Side menu**      | `src/components/NavDrawer.tsx`              | Shortcuts, How carbon credits work, Settings, Help & FAQ, About, Sign out                                                     | Built                                       |
| **Admin**          | `src/app/admin.tsx`                         | Admins only (☰ → Admin): campus totals, then searchable lists of users with points, credits issued, swaps and listings       | Live (read-only; no moderation yet)         |

### The swap loop

```
List item → Another student requests it → Owner accepts (or declines)
   → They meet at the pickup point → Both confirm the hand-over
   → Swap completed → Carbon points awarded to both, item leaves the marketplace
```

- Each step's rules are pure, tested functions in `src/lib/swaps.ts`, used by every backend.
- The server enforces the same steps (`firestore.rules`): only the owner can reply, each person can only confirm for themselves, and points are recorded **once only**, in the same step that completes the swap.
- Either person can cancel before the swap is completed.

---

## Tech stack

| Area               | Choice                                                                              |
| ------------------ | ----------------------------------------------------------------------------------- |
| App                | React Native 0.88 with **Expo SDK 58** (React 19.3)                                 |
| Language           | **TypeScript** (strict mode)                                                        |
| UI                 | **React Native Paper** (Material 3), designed from the Figma Material 3 kit         |
| Navigation         | Expo Router, routes in `src/app` (tabs: Home, Browse, List, Wardrobe, Profile)      |
| Backend            | **Firebase**: Auth, Cloud Firestore, Cloud Storage, Cloud Functions, security rules |
| Carbon data        | UK government (DESNZ) material factors, clothing via the **Climatiq** API; WRAP     |
| Images             | Free Unsplash stock photos for Browse tiles (`docs/image-credits.md`)               |
| Hosting (web demo) | **Render** static site (`render.yaml`)                                              |
| Data layer         | Hooks in `src/api` over one `Backend` interface (`src/backend`); live updates       |
| Testing            | Jest, React Native Testing Library, Expo Router testing; full two-person swap test  |
| Quality            | ESLint, Prettier, Husky pre-commit hooks, GitHub Actions CI                         |
| Project management | Jira (Scrum, 1-week sprints): space **CS385**                                       |

---

## Getting started

### Prerequisites

- Node.js (LTS) and npm
- Git
- The **Expo Go** app on your phone (iOS or Android), updated to support **SDK 58**. Each Expo Go version runs only one SDK, so an out-of-date Expo Go shows a loading circle and then "Something went wrong".

### Run the app

```bash
git clone https://github.com/BBSISK/CS385_Mobile_App.git
cd CS385_Mobile_App
npm install
npx expo start
```

Scan the QR code from inside the Expo Go app (Android) or with the Camera app (iOS).

**On campus Wi-Fi** (eduroam blocks phone-to-laptop connections), use a tunnel instead:

```bash
npx expo start -c --tunnel ngrok
```

### Choose a backend

With no settings the app runs on **demo data** (a yellow notice on the login screen says so; any email and password signs in as `@username123`). To use the Firebase backend:

```bash
cp .env.example .env.local
```

Fill in the values (ask the team; `.env.local` is never committed) and restart Expo with `-c`. Full setup, including the security rules to publish, is in `docs/backend.md`.

### Web version on Render

The same code builds as a website for demos: `npx expo export --platform web` creates `dist/`, and `render.yaml` deploys it to Render as a free static site, redeploying on every merge to `main`. Setup steps: `docs/deploy-render.md`.

### Useful scripts

```bash
npm run lint          # ESLint
npm run typecheck     # tsc --noEmit
npm run format:check  # Prettier
npm test              # Jest unit and component tests
```

CI runs all four on every pull request, and the `check` job must pass before merging.

```bash
npm run seed                       # fill Firebase with demo students, listings and swaps
npm run seed -- --me you@mumail.ie # also give your own account listings and points
npm run seed -- --reset            # remove the demo data
```

The seed needs a Firebase service-account key saved as `firebase-admin-key.json` (never committed); see `docs/backend.md`. Demo students: `aoife.seed@mintedmu.test`, `cian.seed@…`, `niamh.seed@…`, `oisin.seed@…`, all with password `MintedMU-demo1`.

```bash
npm run admin -- --list                    # who is an admin
npm run admin -- --add someone@mumail.ie   # make an account an admin
npm run admin -- --remove someone@mumail.ie
```

The admin script uses the same `firebase-admin-key.json`. See [Admin accounts](#admin-accounts) below.

```bash
npx expo install --check   # are our packages the versions SDK 58 expects?
```

### Admin accounts

The **Admin dashboard** (☰ → Admin, `src/app/admin.tsx`) is live on Firebase. It shows campus totals (credits issued, users, sign-ins in the last 7 days, completed swaps, kg CO₂e saved, open requests, active listings) and searchable lists of users with their points, every credit issued, every swap and every listing. It only reads; it changes nothing.

Only admins see it. An admin is an account with an `admin` custom claim on its Firebase Auth record. The app can't set claims, so a student can't make themselves one.

To add an admin:

1. The person signs up in the app first, so their account exists.
2. On a computer with the project and `firebase-admin-key.json` (see `docs/backend.md`), run `npm run admin -- --add their.email@mumail.ie`. Type the real email, without `< >`.
3. They reload the app (or sign out and in). **Admin** appears at the bottom of the ☰ menu.

Use `npm run admin -- --list` to see the admins and `--remove` to take it away. The data comes from the `adminOverview` Cloud Function, which checks the claim again on the server, so a student who finds the screen is refused. If you change `functions/`, redeploy it with `firebase deploy --only functions:adminOverview`.

In demo mode (no Firebase) the built-in demo student is the admin, so you can try the screen without any setup.

---

## Project structure

```
src/
  app/               Screens and routes (Expo Router): index, browse, list, wardrobe, profile, login, signup,
                     item/[id], edit/[id], category/[name], settings, help, about, carbon-info, _layout
  api/               Hooks the screens use: useItems, addItem, updateItem, useAuth, useMySwaps, useCarbonSummary…
  backend/           One Backend interface (types.ts) and its implementations:
    firebase/          the Firebase backend: the only code that imports the Firebase SDK
    mock.ts            in-memory demo data for tests and offline demos
  components/        Shared UI (TopBar, NavDrawer, ItemCard, ListingForm, SwapCard, CarbonImpact…)
  constants/         Theme, icons per heading and type, Browse tile photos and mock data
  lib/               Pure, unit-tested rules: carbon.ts (headings, types, estimates), listing.ts and signup.ts (form checks),
                     ledger.ts (credits), swaps.ts (swap steps), admin.ts (admin totals)
functions/           Firebase Cloud Functions: `clothingFactor` calls the Climatiq API with the secret key;
                     `adminOverview` sends the admin dashboard its data (admins only)
                     (server-side only; a lint rule stops the app importing it)
scripts/seed/        Demo data and the seed script (Firebase Admin SDK)
scripts/admin/       Make an account an admin (npm run admin)
firestore.rules      Firebase security rules (storage.rules for photos)
docs/                Firebase setup, Render deploy, carbon method and sources, image credits
  video/             The screencast (MintedMU-screencast.mp4) and the 30-second teaser (MintedMU-teaser-30s.mp4)
render.yaml          Render static-site blueprint for the web demo
.github/             PR template and CI workflow
```

Tests sit next to the code they test, in `__tests__` folders.

---

## Data model

The same shapes are used by Firebase and the demo backend (`src/backend/types.ts`, `src/lib/swaps.ts`, `src/lib/ledger.ts`). Firebase stores them as Firestore collections.

| Entity           | Key fields                                                                                                                                               | Firebase                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| **User**         | id, email, username; admins also carry an `admin: true` custom claim                                                                                     | Firebase Auth                                |
| **Item**         | id, ownerId, ownerName, title, description, category, subcategory, condition, size, pickup, photos[], status (`Active` → `Completed`)                    | `items/{id}`                                 |
| **Swap**         | id, itemId, giverId, receiverId, pickup, status (`requested` → `accepted` → `completed`, or `declined` / `cancelled`), giverConfirmed, receiverConfirmed | `swaps/{id}`                                 |
| **Exchange**     | id (= swap id), itemId, giverId, receiverId, subcategory, completedAt                                                                                    | `exchanges/{swapId}`                         |
| **CreditLedger** | exchangeId, userId, role (`giver` / `receiver`), points, kgCO2e (append-only; unique per exchange and user)                                              | worked out in the app by `src/lib/ledger.ts` |
| **CarbonFactor** | subcategory, weightKg, kgCO2ePerKg, source, climatiqActivityId, updatedAt                                                                                | constants in `src/lib/carbon.ts`             |

### Carbon credits

Each type of item has a typical weight and is matched to the UK government factor for what it's mostly made of. The saving from a swap is:

```
kg CO₂e saved = typical weight (kg) × material factor (kg CO₂e per kg) × 0.646
points        = round(kg CO₂e saved × 10)
```

- **Material factors** are UK government (DESNZ 2026, "Material use", primary material production) figures: clothing 22.31 (via Climatiq), IT equipment 24.87, small electricals 5.65, fridges and freezers 4.36, and paper 1.34 for books (DESNZ's own "Books" row is blank).
- **0.646** is WRAP's displacement rate for second-hand clothing: about 65% of second-hand purchases replace buying new. No figure is published for books or electricals, so the same rate is assumed.
- The estimate is deliberately conservative: it covers material production only, not transport, retail, washing or (for books) printing.

| Heading     | Type                      | Weight  | Material factor      | kg CO₂e | Points |
| ----------- | ------------------------- | ------- | -------------------- | ------- | ------ |
| Clothes     | Tops                      | 0.25 kg | Clothing             | 3.6     | 36     |
| Clothes     | Bottoms                   | 0.5 kg  | Clothing             | 7.2     | 72     |
| Clothes     | Outerwear                 | 1.2 kg  | Clothing             | 17.3    | 173    |
| Clothes     | Dresses                   | 0.3 kg  | Clothing             | 4.3     | 43     |
| Clothes     | Footwear                  | 0.9 kg  | Clothing             | 13      | 130    |
| Accessories | Bags                      | 0.6 kg  | Clothing             | 8.6     | 86     |
| Accessories | Scarves & hats            | 0.15 kg | Clothing             | 2.2     | 22     |
| Accessories | Belts & other             | 0.15 kg | Clothing             | 2.2     | 22     |
| Electrical  | Laptops                   | 1.8 kg  | IT equipment         | 28.9    | 289    |
| Electrical  | Tablets & e-readers       | 0.45 kg | IT equipment         | 7.2     | 72     |
| Electrical  | Phones                    | 0.2 kg  | IT equipment         | 3.2     | 32     |
| Electrical  | Monitors & IT accessories | 2.5 kg  | IT equipment         | 40.2    | 402    |
| Electrical  | Headphones & speakers     | 0.4 kg  | Small electricals    | 1.5     | 15     |
| Electrical  | Kitchen appliances        | 1.5 kg  | Small electricals    | 5.5     | 55     |
| Electrical  | Lamps & fans              | 1.2 kg  | Small electricals    | 4.4     | 44     |
| Electrical  | Mini fridges              | 15 kg   | Fridges and freezers | 42.3    | 423    |
| Books       | Textbooks                 | 1.2 kg  | Paper                | 1       | 10     |
| Books       | Hardbacks                 | 0.7 kg  | Paper                | 0.6     | 6      |
| Books       | Paperbacks                | 0.3 kg  | Paper                | 0.3     | 3      |

The older single type "Accessories" still works for existing listings (1.4 kg, 14 points) but is no longer offered.

**Rules:** both the giver and the receiver earn the full points; campus totals count each exchange's CO₂e once; credits are awarded once only per exchange and user.

**Code:** `src/lib/carbon.ts` (estimates), `src/lib/ledger.ts` (credit rules), `src/lib/swaps.ts` (when points are earned), `src/components/CarbonImpact.tsx` (Item detail card), `src/api/carbon.ts` (data layer), `src/components/LiveFactorCard.tsx` and `functions/` (live check against the Climatiq API). Method, sources and limitations: `docs/carbon-credits.md`; also explained in the app under ☰ → How carbon credits work.

---

## How we work

### Branches, commits and PRs

Every piece of work starts from a Jira ticket. Putting the ticket key in all three places links the work to Jira automatically:

|          | Format                      | Example                           |
| -------- | --------------------------- | --------------------------------- |
| Branch   | `CS385-<ticket>-short-desc` | `CS385-27-upload-form`            |
| Commit   | `CS385-<ticket> message`    | `CS385-27 add title validation`   |
| PR title | `CS385-<ticket> Title`      | `CS385-27 Upload form validation` |

- `main` is protected: all changes go through a **pull request with 1 approval**, and force pushes are blocked.
- Fill in the PR template checklist on every PR.
- Each member reviews at least one teammate's PR every sprint.

### Definition of Done

A ticket is **Done** when:

- [ ] Acceptance criteria on the Jira ticket are met
- [ ] Code is **properly commented**: TSDoc on every exported component, hook and function, and "why" comments on non-obvious logic
- [ ] Code reviewed and approved by a teammate
- [ ] Tests added/updated and passing in CI
- [ ] Demoed on a real device or simulator

### Sprint rhythm (1-week sprints)

- **Monday:** sprint planning
- **2–3× per week:** short stand-up
- **Friday:** sprint review and retro
- **Before each project lab:** board up to date and every member ready to show their own tickets

---

## Sprint plan

| Sprint            | Dates          | Goal                                                                                    |
| ----------------- | -------------- | --------------------------------------------------------------------------------------- |
| 1 – Foundations   | 19–25 Oct      | Idea approved against the theme; repo, scaffold, wireframes, backend chosen, data model |
| 2 – Auth & API    | 26 Oct – 1 Nov | Maynooth-email sign-up and login; typed API layer; CI; UI kit                           |
| 3 – Upload        | 2–8 Nov        | Post an item with photos; security rules; admin role                                    |
| 4 – Marketplace   | 9–15 Nov       | Browse, search, item detail, request an item; unit tests                                |
| 5 – Exchanges     | 16–22 Nov      | Full exchange loop; carbon credits awarded exactly once                                 |
| 6 – Account       | 23–29 Nov      | Account status screen; seed data; analytics queries                                     |
| 7 – Admin         | 30 Nov – 6 Dec | Transactions, analytics charts, moderation; **feature-complete**                        |
| 8 – Test & polish | 7–13 Dec       | Feature freeze; end-to-end test; accessibility; commenting pass                         |
| 9 – Submit        | 14–22 Dec      | Screencast recorded; code and video submitted                                           |

---

## Coursework deliverables

- [ ] All source code, **commented properly**
- [x] A short **screencast video** of the app working (a working demo): see "Videos" below

### Videos

| File                                 | What it is                                                                                                       | Length | Size  |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| `docs/video/MintedMU-screencast.mp4` | The submission screencast: one swap from sign-up to carbon points, plus the admin dashboard, with our commentary | 4:47   | 16 MB |
| `docs/video/MintedMU-teaser-30s.mp4` | A 30-second vertical teaser (1080×1920) with music, for social media and the web intro                           | 0:30   | 9 MB  |

The screencast shows two seed students side by side (Aoife giving, Cian receiving, then Niamh as an admin) on the live web version. Each scene has an on-screen panel naming the brief requirement it covers; the scene list is in `BRIEF-COMPLIANCE.md`, section 4. The background music was generated for the video and is royalty-free.

The web version shows a smaller copy of the teaser (`public/intro/`, 2 MB) the first time someone opens it: it starts muted (browsers block sound until you tap), with Skip and Tap for sound buttons, and the browser remembers so it shows only once. Add `?intro=1` to the address to see it again, or `?intro=0` to skip it. Code: `src/components/IntroVideo.web.tsx`, `src/lib/intro.ts`. Other students' accounts are hidden or blurred.

- [ ] Submitted before the deadline: **Tuesday 22 December 2026, 12:00 noon (Maynooth time)**, as set in the Lecture 21 brief. See `BRIEF-COMPLIANCE.md` for how we meet each part of the brief.

Individual engagement is assessed in the **6 project labs**. Each member's work should be traceable through their Jira tickets, commits, PRs and code reviews (see `docs/contributions.md`).

---

## Team

| Member        | Role                |
| ------------- | ------------------- |
| Barry Sisk    | Lead / Scrum Master |
| Aisha Hussein | QA Admin            |
| Sean Keane    | Front End Wireframe |
| Adam O'Keeffe | Back End            |

Roles: **Lead / Scrum Master**, **Frontend**, **Backend**, **QA / Design**. Everyone writes code, tests and comments.

---

## Licence

Coursework for CS385 at Maynooth University. All rights reserved by the team members unless stated otherwise.
