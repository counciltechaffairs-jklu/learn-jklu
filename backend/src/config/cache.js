import 'dotenv/config';
import zlib from 'node:zlib';
import { LRUCache } from 'lru-cache';
import Redis from 'ioredis';

/**
 * Dual-Mode 2-Tier High-Concurrency Cache (L1 In-Memory LRU + L2 Upstash REST or Serverless-Safe ioredis)
 * with Singleflight Stampede Protection & Gzip Compression.
 */
const l1Cache = new LRUCache({
  max: 1500,
  ttl: 60 * 1000,
  allowStale: false,
});

const inFlightRequests = new Map();
const localRateCounters = new Map();

const CACHE_KEY_PREFIX = 'jklu:cache:';
const MAX_REDIS_VALUE_BYTES = 512 * 1024;
const GZIP_THRESHOLD_BYTES = 16 * 1024;
const GZIP_PREFIX = 'gz:';

const UPSTASH_URL = String(process.env.UPSTASH_REDIS_REST_URL || '')
  .trim()
  .replace(/\/+$/, '');
const UPSTASH_TOKEN = String(process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
const useUpstash = Boolean(UPSTASH_URL && UPSTASH_TOKEN);

const REDIS_URL = String(process.env.REDIS_URL || '').trim();
const IS_SERVERLESS = Boolean(
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION
);
const IDLE_DISCONNECT_MS = Math.max(1000, Number(process.env.REDIS_IDLE_DISCONNECT_MS || 5000));
const ERROR_COOLDOWN_MS = 60 * 1000;

let redisClient = null;
let redisConnected = false;
let redisConnectPromise = null;
let redisCooldownUntil = 0;
let idleTimer = null;

let cacheHits = 0;
let l2RedisHits = 0;
let cacheMisses = 0;
let stampedesPrevented = 0;

if (!useUpstash && REDIS_URL) {
  try {
    redisClient = new Redis(REDIS_URL, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableReadyCheck: false,
      enableOfflineQueue: false,
      connectTimeout: 2500,
      retryStrategy: () => null,
    });

    redisClient.on('ready', () => {
      redisConnected = true;
      redisCooldownUntil = 0;
    });

    redisClient.on('end', () => {
      redisConnected = false;
    });

    redisClient.on('close', () => {
      redisConnected = false;
    });

    redisClient.on('error', (err) => {
      redisConnected = false;
      redisCooldownUntil = Date.now() + ERROR_COOLDOWN_MS;
      console.warn('⚠️ [Cache] Redis L2 warning (falling back to L1):', err.message);
    });
  } catch (err) {
    console.warn('⚠️ [Cache] Failed to initialize Redis client:', err.message);
  }
}

function touchIdleTimer() {
  if (!IS_SERVERLESS || !redisClient) return;
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    idleTimer = null;
    if (redisClient && redisClient.status !== 'end') {
      try {
        redisClient.disconnect();
      } catch {}
    }
    redisConnected = false;
  }, IDLE_DISCONNECT_MS);
  idleTimer.unref();
}

async function ensureTcpReady() {
  if (!redisClient) return false;
  if (Date.now() < redisCooldownUntil) return false;
  if (redisClient.status === 'ready') {
    redisConnected = true;
    touchIdleTimer();
    return true;
  }
  if (redisConnectPromise) return redisConnectPromise;

  redisConnectPromise = (async () => {
    try {
      await redisClient.connect();
      redisConnected = redisClient.status === 'ready';
      if (redisConnected) {
        redisCooldownUntil = 0;
        touchIdleTimer();
      }
      return redisConnected;
    } catch {
      redisConnected = false;
      redisCooldownUntil = Date.now() + ERROR_COOLDOWN_MS;
      try {
        redisClient.disconnect();
      } catch {}
      return false;
    } finally {
      redisConnectPromise = null;
    }
  })();

  return redisConnectPromise;
}

async function upstashCmd(args) {
  if (!useUpstash || Date.now() < redisCooldownUntil) return { ok: false, result: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const resp = await fetch(UPSTASH_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${UPSTASH_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(args),
    });
    if (!resp.ok) {
      if (resp.status >= 500 || resp.status === 429) {
        redisCooldownUntil = Date.now() + ERROR_COOLDOWN_MS;
      }
      return { ok: false, result: null };
    }
    const json = await resp.json();
    if (json?.error) return { ok: false, result: null };
    redisCooldownUntil = 0;
    return { ok: true, result: json?.result ?? null };
  } catch {
    redisCooldownUntil = Date.now() + 15000;
    return { ok: false, result: null };
  } finally {
    clearTimeout(timer);
  }
}

async function l2Get(fullKey) {
  if (useUpstash) {
    const r = await upstashCmd(['GET', fullKey]);
    return r.ok ? r.result : null;
  }
  if (!(await ensureTcpReady())) return null;
  try {
    const val = await redisClient.get(fullKey);
    touchIdleTimer();
    return val;
  } catch {
    return null;
  }
}

async function l2SetEx(fullKey, ttlSeconds, value) {
  if (useUpstash) {
    await upstashCmd(['SET', fullKey, value, 'EX', ttlSeconds]);
    return;
  }
  if (!(await ensureTcpReady())) return;
  try {
    await redisClient.set(fullKey, value, 'EX', ttlSeconds);
    touchIdleTimer();
  } catch {}
}

async function l2IncrWithTtl(fullKey, windowSec) {
  if (useUpstash) {
    const r = await upstashCmd(['INCR', fullKey]);
    if (!r.ok || r.result === null) return null;
    const count = Number(r.result);
    if (count === 1) {
      await upstashCmd(['EXPIRE', fullKey, windowSec]);
    }
    return count;
  }
  if (!(await ensureTcpReady())) return null;
  try {
    const results = await redisClient.multi().incr(fullKey).ttl(fullKey).exec();
    const count = Number(results?.[0]?.[1] ?? 1);
    const ttl = Number(results?.[1]?.[1] ?? -1);
    if (count === 1 || ttl < 0) {
      await redisClient.expire(fullKey, windowSec);
    }
    touchIdleTimer();
    return count;
  } catch {
    return null;
  }
}

async function scanAndDeleteRedisPattern(pattern) {
  if (useUpstash) {
    let cursor = '0';
    do {
      const r = await upstashCmd(['SCAN', cursor, 'MATCH', pattern, 'COUNT', 200]);
      if (!r.ok || !Array.isArray(r.result)) break;
      cursor = String(r.result[0] ?? '0');
      const keys = Array.isArray(r.result[1]) ? r.result[1] : [];
      if (keys.length > 0) await upstashCmd(['DEL', ...keys]);
    } while (cursor !== '0');
    return;
  }
  if (!(await ensureTcpReady())) return;
  try {
    let cursor = '0';
    do {
      const [nextCursor, keys] = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 200);
      cursor = String(nextCursor ?? '0');
      if (Array.isArray(keys) && keys.length > 0) {
        await redisClient.del(...keys);
      }
    } while (cursor !== '0');
    touchIdleTimer();
  } catch {}
}

export async function flushRedisCache() {
  l1Cache.clear();
  try {
    await scanAndDeleteRedisPattern(`${CACHE_KEY_PREFIX}*`);
  } catch {}
}

export async function closeCache() {
  if (idleTimer) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      try {
        redisClient.disconnect();
      } catch {}
    }
    redisClient = null;
    redisConnected = false;
  }
}

export async function getOrSetCache(key, ttlMs, fetcher) {
  const cachedL1 = l1Cache.get(key);
  if (cachedL1 !== undefined) {
    cacheHits++;
    return cachedL1;
  }

  const existingPromise = inFlightRequests.get(key);
  if (existingPromise) {
    stampedesPrevented++;
    return existingPromise;
  }

  const promise = (async () => {
    try {
      const rawL2 = await l2Get(`${CACHE_KEY_PREFIX}${key}`);
      if (rawL2) {
        try {
          const jsonText = rawL2.startsWith(GZIP_PREFIX)
            ? zlib.gunzipSync(Buffer.from(rawL2.slice(GZIP_PREFIX.length), 'base64')).toString('utf8')
            : rawL2;
          const parsed = JSON.parse(jsonText);
          l1Cache.set(key, parsed, { ttl: ttlMs });
          cacheHits++;
          l2RedisHits++;
          return parsed;
        } catch {}
      }

      cacheMisses++;
      const freshData = await fetcher();

      // Skip caching null/undefined (e.g. 404 misses) to prevent cache pollution & negative-cache poisoning
      if (freshData === undefined || freshData === null) {
        return freshData;
      }

      l1Cache.set(key, freshData, { ttl: ttlMs });

      if (useUpstash || redisClient) {
        try {
          const serialized = JSON.stringify(freshData);
          const payload =
            Buffer.byteLength(serialized, 'utf8') > GZIP_THRESHOLD_BYTES
              ? GZIP_PREFIX + zlib.gzipSync(serialized, { level: 6 }).toString('base64')
              : serialized;
          if (Buffer.byteLength(payload, 'utf8') <= MAX_REDIS_VALUE_BYTES) {
            const ttlSeconds = Math.max(5, Math.min(1800, Math.round(ttlMs / 1000)));
            l2SetEx(`${CACHE_KEY_PREFIX}${key}`, ttlSeconds, payload).catch(() => {});
          }
        } catch {}
      }

      return freshData;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

export function invalidateCachePrefix(prefix) {
  if (!prefix) {
    l1Cache.clear();
    // Only delete cache keys; preserve rate-limit keys (jklu:rl:*)
    scanAndDeleteRedisPattern(`${CACHE_KEY_PREFIX}*`).catch(() => {});
    return;
  }
  for (const key of l1Cache.keys()) {
    if (key.startsWith(prefix)) {
      l1Cache.delete(key);
    }
  }
  scanAndDeleteRedisPattern(`${CACHE_KEY_PREFIX}${prefix}*`).catch(() => {});
}

export function getCacheMetrics() {
  const total = cacheHits + cacheMisses;
  const l2Driver = useUpstash
    ? 'upstash-rest'
    : REDIS_URL
      ? IS_SERVERLESS
        ? 'ioredis-serverless'
        : 'ioredis'
      : 'none';
  return {
    l1Entries: l1Cache.size,
    l2Driver,
    l2Configured: Boolean(useUpstash || REDIS_URL),
    l2RedisConnected: useUpstash ? Date.now() >= redisCooldownUntil : redisConnected,
    l2RedisHits,
    hits: cacheHits,
    misses: cacheMisses,
    hitRatePct: total > 0 ? Number(((cacheHits / total) * 100).toFixed(2)) : 100,
    stampedesPrevented,
    inFlightCount: inFlightRequests.size,
  };
}

export async function checkRateLimitWindow(key, maxCount, windowSec) {
  const fullKey = `jklu:rl:${key}`;
  const l2Count = await l2IncrWithTtl(fullKey, windowSec);
  if (l2Count !== null) {
    return l2Count <= maxCount;
  }

  const now = Date.now();
  if (localRateCounters.size > 5000) {
    for (const [k, entry] of localRateCounters.entries()) {
      if (now >= entry.expiresAt) localRateCounters.delete(k);
    }
  }
  const existing = localRateCounters.get(fullKey);
  if (!existing || now >= existing.expiresAt) {
    localRateCounters.set(fullKey, { count: 1, expiresAt: now + windowSec * 1000 });
    return true;
  }
  existing.count += 1;
  return existing.count <= maxCount;
}

export async function incrementRateLimitCounter(key, windowMs) {
  const fullKey = `jklu:rl:${key}`;
  const windowSec = Math.max(1, Math.ceil(Number(windowMs || 60000) / 1000));

  if (useUpstash) {
    const r = await upstashCmd(['INCR', fullKey]);
    if (r.ok && r.result !== null) {
      const totalHits = Number(r.result);
      let ttlMs = windowSec * 1000;
      if (totalHits === 1) {
        await upstashCmd(['PEXPIRE', fullKey, windowSec * 1000]);
      } else {
        const pttl = await upstashCmd(['PTTL', fullKey]);
        if (pttl.ok && Number(pttl.result) > 0) ttlMs = Number(pttl.result);
      }
      return { totalHits, resetTime: new Date(Date.now() + ttlMs) };
    }
  } else if (await ensureTcpReady()) {
    try {
      const results = await redisClient.multi().incr(fullKey).pttl(fullKey).exec();
      const totalHits = Number(results?.[0]?.[1] ?? 1);
      let ttlMs = Number(results?.[1]?.[1] ?? -1);
      if (totalHits === 1 || ttlMs < 0) {
        ttlMs = windowSec * 1000;
        await redisClient.pexpire(fullKey, ttlMs);
      }
      touchIdleTimer();
      return { totalHits, resetTime: new Date(Date.now() + ttlMs) };
    } catch {}
  }

  const now = Date.now();
  if (localRateCounters.size > 5000) {
    for (const [k, entry] of localRateCounters.entries()) {
      if (now >= entry.expiresAt) localRateCounters.delete(k);
    }
  }
  const existing = localRateCounters.get(fullKey);
  if (!existing || now >= existing.expiresAt) {
    const expiresAt = now + windowSec * 1000;
    localRateCounters.set(fullKey, { count: 1, expiresAt });
    return { totalHits: 1, resetTime: new Date(expiresAt) };
  }
  existing.count += 1;
  return { totalHits: existing.count, resetTime: new Date(existing.expiresAt) };
}

export async function decrementRateLimitCounter(key) {
  const fullKey = `jklu:rl:${key}`;
  if (useUpstash) {
    const r = await upstashCmd(['DECR', fullKey]);
    if (r.ok) return;
  } else if (await ensureTcpReady()) {
    try {
      await redisClient.decr(fullKey);
      touchIdleTimer();
      return;
    } catch {}
  }
  const existing = localRateCounters.get(fullKey);
  if (existing && existing.count > 0) {
    existing.count -= 1;
  }
}

export async function resetRateLimitCounter(key) {
  const fullKey = `jklu:rl:${key}`;
  localRateCounters.delete(fullKey);
  if (useUpstash) {
    await upstashCmd(['DEL', fullKey]);
  } else if (await ensureTcpReady()) {
    try {
      await redisClient.del(fullKey);
      touchIdleTimer();
    } catch {}
  }
}
