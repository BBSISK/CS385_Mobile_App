/**
 * The logic behind the `clothingFactor` Cloud Function, kept free of Firebase imports so it
 * can be tested in Jest. index.ts wires it to Firestore and the Climatiq secret.
 *
 * To stay well inside Climatiq's free plan, the factor is cached in Firestore and Climatiq is
 * asked again at most once every {@link CACHE_HOURS} hours, however many students open the
 * screen. If Climatiq fails, the last good answer is used; if there has never been one, the
 * app's own built-in factor is returned, so the screen always has something true to show.
 */
import { ClimatiqFactorResult } from './climatiq';

/** How long a Climatiq answer is reused before asking again. */
export const CACHE_HOURS = 24;

/**
 * The built-in clothing factor (kg CO₂e per kg). Must match CLOTHING_KG_CO2E_PER_KG in
 * src/lib/carbon.ts, which is what the app's points use.
 */
export const BUILT_IN_CLOTHING_FACTOR = 22.31;

/** What the function sends back to the app (and what is cached in Firestore). */
export interface ClothingFactorAnswer {
  /** kg CO₂e per kg of clothing. */
  kgCo2ePerKg: number;
  /** "Climatiq" when the number came from the API, "built-in" when it is the app's own. */
  provider: 'Climatiq' | 'built-in';
  /** Climatiq's factor ID, or null for the built-in value. */
  factorId: string | null;
  /** Original publisher of the factor, e.g. "BEIS", if Climatiq said. */
  source: string | null;
  /** Year of the factor, if Climatiq said. */
  year: number | null;
  /** When Climatiq was asked (ISO time), or null for the built-in value. */
  fetchedAt: string | null;
  /** True when this answer was reused from the cache rather than asked for just now. */
  cached: boolean;
  /**
   * Set when Climatiq failed just now and this is a fallback: the failure reason, e.g.
   * "unauthorized" (wrong key) or "bad_request". Null when all went well.
   */
  fallbackReason?: string | null;
}

/** Where the last good answer is kept (a Firestore document in the real function). */
export interface FactorCache {
  read(): Promise<ClothingFactorAnswer | null>;
  write(answer: ClothingFactorAnswer): Promise<void>;
}

/** The answer used when Climatiq has never answered. */
export const BUILT_IN_ANSWER: ClothingFactorAnswer = {
  kgCo2ePerKg: BUILT_IN_CLOTHING_FACTOR,
  provider: 'built-in',
  factorId: null,
  source: 'BEIS/DESNZ 2026 (built into the app)',
  year: null,
  fetchedAt: null,
  cached: false,
};

/**
 * Whether a cached answer is recent enough to reuse.
 * @param fetchedAt - when Climatiq was asked (ISO time), or null
 * @param now - the current time in milliseconds
 * @returns true if it was fetched less than {@link CACHE_HOURS} hours ago
 */
export function isFresh(fetchedAt: string | null, now: number): boolean {
  if (!fetchedAt) return false;
  const age = now - Date.parse(fetchedAt);
  return age >= 0 && age < CACHE_HOURS * 60 * 60 * 1000;
}

/**
 * Works out the clothing factor to send to the app.
 * @param cache - where the last good answer is kept
 * @param askClimatiq - calls Climatiq (fetchClothingFactor with the secret key)
 * @param now - the current time in milliseconds
 * @param log - where to report a Climatiq failure (the function's logger)
 * @returns a fresh or cached Climatiq answer, or the built-in factor
 */
export async function getClothingFactor(
  cache: FactorCache,
  askClimatiq: () => Promise<ClimatiqFactorResult>,
  now: number,
  log: (message: string, details: object) => void = () => undefined,
): Promise<ClothingFactorAnswer> {
  const cached = await cache.read();
  if (cached && isFresh(cached.fetchedAt, now)) return { ...cached, cached: true };

  const result = await askClimatiq();
  if (result.ok) {
    const answer: ClothingFactorAnswer = {
      kgCo2ePerKg: result.kgCo2ePerKg,
      provider: 'Climatiq',
      factorId: result.factorId,
      source: result.source,
      year: result.year,
      fetchedAt: new Date(now).toISOString(),
      cached: false,
    };
    await cache.write(answer);
    return answer;
  }

  log('Climatiq request failed; using the last good answer or the built-in factor', result);
  const fallbackReason = result.status ? `${result.reason} (HTTP ${result.status})` : result.reason;
  return cached
    ? { ...cached, cached: true, fallbackReason }
    : { ...BUILT_IN_ANSWER, fallbackReason };
}
