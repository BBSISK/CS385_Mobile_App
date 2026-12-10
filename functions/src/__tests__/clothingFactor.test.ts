import { describe, expect, it, jest } from '@jest/globals';
import { CLOTHING_KG_CO2E_PER_KG } from '../../../src/lib/carbon';
import type { ClimatiqFactorResult } from '../climatiq';
import {
  BUILT_IN_ANSWER,
  BUILT_IN_CLOTHING_FACTOR,
  ClothingFactorAnswer,
  FactorCache,
  getClothingFactor,
  isFresh,
} from '../clothingFactor';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const HOUR = 60 * 60 * 1000;

const climatiqOk: ClimatiqFactorResult = {
  ok: true,
  kgCo2ePerKg: 22.31,
  factorId: 'b510ce09-872e-82c3-8cbe-823f1ce5ecbc',
  source: 'BEIS',
  year: 2026,
};

/** A cached Climatiq answer fetched `hoursAgo` hours before NOW. */
function cachedAnswer(hoursAgo: number): ClothingFactorAnswer {
  return {
    kgCo2ePerKg: 21.5,
    provider: 'Climatiq',
    factorId: 'old-id',
    source: 'BEIS',
    year: 2025,
    fetchedAt: new Date(NOW - hoursAgo * HOUR).toISOString(),
    cached: false,
  };
}

/** An in-memory cache, so the tests can see what was written. */
function memoryCache(start: ClothingFactorAnswer | null) {
  let stored = start;
  const cache: FactorCache = {
    read: async () => stored,
    write: jest.fn(async (answer: ClothingFactorAnswer) => {
      stored = answer;
    }),
  };
  return cache;
}

describe('isFresh', () => {
  it('reuses answers younger than a day', () => {
    expect(isFresh(new Date(NOW - 23 * HOUR).toISOString(), NOW)).toBe(true);
  });

  it('asks again after a day, or when there is no time', () => {
    expect(isFresh(new Date(NOW - 25 * HOUR).toISOString(), NOW)).toBe(false);
    expect(isFresh(null, NOW)).toBe(false);
  });
});

describe('getClothingFactor', () => {
  it('uses a fresh cached answer without calling Climatiq', async () => {
    const ask = jest.fn(async () => climatiqOk);
    const answer = await getClothingFactor(memoryCache(cachedAnswer(2)), ask, NOW);

    expect(ask).not.toHaveBeenCalled();
    expect(answer).toMatchObject({ kgCo2ePerKg: 21.5, provider: 'Climatiq', cached: true });
  });

  it('asks Climatiq when the cache is old, and saves the new answer', async () => {
    const cache = memoryCache(cachedAnswer(30));
    const answer = await getClothingFactor(cache, async () => climatiqOk, NOW);

    expect(answer).toEqual({
      kgCo2ePerKg: 22.31,
      provider: 'Climatiq',
      factorId: 'b510ce09-872e-82c3-8cbe-823f1ce5ecbc',
      source: 'BEIS',
      year: 2026,
      fetchedAt: '2026-12-10T12:00:00.000Z',
      cached: false,
    });
    expect(cache.write).toHaveBeenCalledWith(answer);
  });

  it('falls back to the last good answer when Climatiq fails', async () => {
    const log = jest.fn();
    const answer = await getClothingFactor(
      memoryCache(cachedAnswer(30)),
      async () => ({ ok: false, reason: 'server_error', status: 503 }),
      NOW,
      log,
    );

    expect(answer).toMatchObject({
      kgCo2ePerKg: 21.5,
      cached: true,
      fallbackReason: 'server_error (HTTP 503)',
    });
    expect(log).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ ok: false }));
  });

  it('falls back to the built-in factor when Climatiq has never answered', async () => {
    const cache = memoryCache(null);
    const answer = await getClothingFactor(
      cache,
      async () => ({ ok: false, reason: 'missing_key' }),
      NOW,
    );

    expect(answer).toEqual({ ...BUILT_IN_ANSWER, fallbackReason: 'missing_key' });
    expect(cache.write).not.toHaveBeenCalled();
  });

  it('uses the same built-in factor as the app’s points', () => {
    expect(BUILT_IN_CLOTHING_FACTOR).toBe(CLOTHING_KG_CO2E_PER_KG);
  });
});
