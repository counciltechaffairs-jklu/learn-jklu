import { describe, it, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPasswordNonBlocking,
  verifyPasswordNonBlocking,
  closeCryptoPool,
} from '../src/config/cryptoPool.js';
import { isObjectStorageConfigured, uploadBinaryObject } from '../src/utils/objectStorage.js';

after(async () => {
  await closeCryptoPool();
});

describe('cryptoPool worker & objectStorage seam', () => {
  it('hashes and verifies passwords off-thread cleanly', async () => {
    const hash = await hashPasswordNonBlocking('LearnJKLU#2026', 6);
    assert.ok(hash && hash.startsWith('$2'));
    assert.equal(await verifyPasswordNonBlocking('LearnJKLU#2026', hash), true);
    assert.equal(await verifyPasswordNonBlocking('WrongPass', hash), false);
  });

  it('returns null gracefully from objectStorage when unconfigured', async () => {
    if (!isObjectStorageConfigured()) {
      const res = await uploadBinaryObject('test/key.bin', Buffer.from('abc'));
      assert.equal(res, null);
    }
  });
});
