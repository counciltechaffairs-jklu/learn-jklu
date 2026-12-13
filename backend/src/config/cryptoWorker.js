import { parentPort } from 'node:worker_threads';
import bcrypt from 'bcryptjs';

if (parentPort) {
  parentPort.on('message', async (msg) => {
    const { id, op, password, hash, rounds } = msg || {};
    try {
      if (op === 'compare') {
        const result = await bcrypt.compare(String(password || ''), String(hash || ''));
        parentPort.postMessage({ id, ok: true, result });
      } else if (op === 'hash') {
        const result = await bcrypt.hash(String(password || ''), Number(rounds || 10));
        parentPort.postMessage({ id, ok: true, result });
      } else {
        parentPort.postMessage({ id, ok: false, error: 'Unsupported crypto op' });
      }
    } catch (err) {
      parentPort.postMessage({ id, ok: false, error: err?.message || 'Crypto worker failed' });
    }
  });
}
