import bcrypt from 'bcryptjs';
import { LRUCache } from 'lru-cache';
import crypto from 'node:crypto';
import { Worker } from 'node:worker_threads';

/**
 * Off-Main-Thread Async Crypto Engine with Singleflight & Fast-Path LRU Cache.
 * Dispatches bcrypt compare/hash to a dedicated worker_threads worker so
 * credential-stuffing bursts never block the Express.js event loop.
 */
const verifiedAuthCache = new LRUCache({
  max: 10000,
  ttl: 5 * 60 * 1000,
});

const inFlightVerifications = new Map();
const pendingWorkerJobs = new Map();
let cryptoWorker = null;
let nextJobId = 1;

function ensureCryptoWorker() {
  if (cryptoWorker) return cryptoWorker;
  try {
    const worker = new Worker(new URL('./cryptoWorker.js', import.meta.url));
    worker.unref();
    worker.on('message', (msg) => {
      const pending = pendingWorkerJobs.get(msg?.id);
      if (!pending) return;
      pendingWorkerJobs.delete(msg.id);
      if (msg.ok) pending.resolve(msg.result);
      else pending.reject(new Error(msg.error || 'Crypto worker error'));
    });
    worker.on('error', (err) => {
      for (const [, p] of pendingWorkerJobs.entries()) p.reject(err);
      pendingWorkerJobs.clear();
      cryptoWorker = null;
    });
    worker.on('exit', () => {
      for (const [, p] of pendingWorkerJobs.entries()) {
        p.reject(new Error('Crypto worker exited'));
      }
      pendingWorkerJobs.clear();
      cryptoWorker = null;
    });
    cryptoWorker = worker;
    return cryptoWorker;
  } catch {
    return null;
  }
}

function runWorkerOp(payload) {
  const worker = ensureCryptoWorker();
  if (!worker) return null;
  const id = nextJobId++;
  return new Promise((resolve, reject) => {
    pendingWorkerJobs.set(id, { resolve, reject });
    worker.postMessage({ id, ...payload });
  });
}

function getFastKey(password, hash) {
  return crypto.createHash('sha256').update(`${password}:${hash}`).digest('hex');
}

export async function verifyPasswordNonBlocking(password, hash) {
  if (!password || !hash) return false;
  const cacheKey = getFastKey(password, hash);
  const cached = verifiedAuthCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const existing = inFlightVerifications.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    try {
      let isMatch;
      try {
        const workerRes = await runWorkerOp({ op: 'compare', password, hash });
        isMatch = workerRes !== null ? Boolean(workerRes) : await bcrypt.compare(password, hash);
      } catch {
        isMatch = await bcrypt.compare(password, hash);
      }
      verifiedAuthCache.set(cacheKey, isMatch);
      return isMatch;
    } finally {
      inFlightVerifications.delete(cacheKey);
    }
  })();

  inFlightVerifications.set(cacheKey, promise);
  return promise;
}

export async function hashPasswordNonBlocking(password, rounds = 10) {
  try {
    const workerRes = await runWorkerOp({ op: 'hash', password, rounds });
    if (workerRes !== null) return workerRes;
  } catch {}
  return bcrypt.hash(password, rounds);
}

export async function closeCryptoPool() {
  if (cryptoWorker) {
    try {
      await cryptoWorker.terminate();
    } catch {}
    cryptoWorker = null;
  }
}
