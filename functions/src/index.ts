/**
 * MintedMU Cloud Functions (Firebase).
 *
 * `clothingFactor` is a callable function: the app calls it (see src/backend/firebase in the
 * app), it calls the Climatiq API with our secret key, and it returns the current UK
 * government emission factor for clothing. The key lives only here, as a Firebase secret, so
 * it never ends up inside the app.
 *
 * Setup and deploy steps: docs/backend.md, "The Climatiq Cloud Function".
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/https';
import { logger } from 'firebase-functions';
import { defineSecret } from 'firebase-functions/params';
import { fetchClothingFactor } from './climatiq';
import { ClothingFactorAnswer, FactorCache, getClothingFactor } from './clothingFactor';

initializeApp();

/** Set with `firebase functions:secrets:set CLIMATIQ_API_KEY`. */
// trim() below: a key pasted with a trailing space or newline would be rejected with a 401.
const climatiqKey = defineSecret('CLIMATIQ_API_KEY');

/**
 * Region the function runs in. Must match FUNCTIONS_REGION in the app
 * (src/backend/firebase/index.ts), or the app won't find it.
 */
const REGION = 'europe-west1';

/** The last good Climatiq answer, in Firestore. Only this function writes it. */
const firestoreCache: FactorCache = {
  async read() {
    const snap = await getFirestore().doc('carbonFactors/clothing').get();
    return snap.exists ? (snap.data() as ClothingFactorAnswer) : null;
  },
  async write(answer) {
    await getFirestore().doc('carbonFactors/clothing').set(answer);
  },
};

export const clothingFactor = onCall(
  // maxInstances keeps a runaway loop from running up a bill.
  { region: REGION, secrets: [climatiqKey], maxInstances: 2, timeoutSeconds: 20 },
  async (request): Promise<ClothingFactorAnswer> => {
    // Only signed-in students can call it, so strangers can't use up our Climatiq quota.
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Log in to see the live carbon factor.');
    }
    return getClothingFactor(
      firestoreCache,
      () => fetchClothingFactor({ apiKey: climatiqKey.value().trim() }),
      Date.now(),
      (message, details) => logger.warn(message, details),
    );
  },
);
