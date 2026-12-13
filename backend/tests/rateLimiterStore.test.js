import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHybridRateLimitStore } from '../src/middleware/rateLimiters.js';
import { closeCache } from '../src/config/cache.js';

after(async () => {
  await closeCache();
});

describe('createHybridRateLimitStore', () => {
  it('increments, decrements, and resets keys cleanly within the window', async () => {
    const store = createHybridRateLimitStore('test_unit');
    store.init({ windowMs: 60_000 });

    const key = `127.0.0.1_${Date.now()}`;
    const first = await store.increment(key);
    assert.equal(first.totalHits, 1);
    assert.ok(first.resetTime instanceof Date);
    assert.ok(first.resetTime.getTime() > Date.now());

    const second = await store.increment(key);
    assert.equal(second.totalHits, 2);

    await store.decrement(key);
    const third = await store.increment(key);
    assert.equal(third.totalHits, 2);

    await store.resetKey(key);
    const afterReset = await store.increment(key);
    assert.equal(afterReset.totalHits, 1);

    await store.resetKey(key);
  });
});
