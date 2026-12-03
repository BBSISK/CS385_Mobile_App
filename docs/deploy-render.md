# Deploying the web app to Render

The phone app runs in Expo Go. The same code also builds as a website, which Render hosts as a free **static site**: handy for demos, examiners and teammates without Expo Go.

`render.yaml` in the repo root describes the site, so Render sets it up in one go (a "Blueprint").

## First time (about 10 minutes)

1. Make sure `render.yaml` is on `main` on GitHub.
2. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Blueprint**.
3. Connect GitHub if asked, and choose **BBSISK/CS385_Mobile_App**.
4. Render reads `render.yaml` and shows one static site called **mintedmu**. It asks for the Firebase settings marked "sync: false". Copy each value from your `.env.local`:
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
5. Click **Apply**. The first build takes 3–5 minutes. The site appears at `https://mintedmu.onrender.com` (or a similar name if that's taken).
6. In the Firebase console → **Authentication → Settings → Authorized domains**, add the `onrender.com` address (without `https://`). Email and password sign-in works without it, but it's needed for any sign-in method added later.

These Firebase values are not secret (they're inside every copy of the app); what protects the data is `firestore.rules`.

## After that

- Every merge to `main` redeploys the site automatically.
- Changing a setting in Render (Environment tab) needs **Manual Deploy → Clear build cache & deploy**, because `EXPO_PUBLIC_*` values are built into the site.
- When the Supabase backend is ready, set `EXPO_PUBLIC_BACKEND=supabase` and add its settings.

## If something goes wrong

| Problem                                | Fix                                                                                                               |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Build fails at `npm ci`                | The lock file is out of date: run `npm install` locally, commit `package-lock.json`.                              |
| Site shows the yellow "Demo mode" box  | `EXPO_PUBLIC_BACKEND` or a Firebase value is missing: check the Environment tab, then clear build cache & deploy. |
| Refreshing a page gives "Not Found"    | The rewrite rule is missing: check **Redirects/Rewrites** has `/*` → `/index.html` (Rewrite).                     |
| "Permission denied" when using the app | Publish the latest `firestore.rules` in the Firebase console.                                                     |
