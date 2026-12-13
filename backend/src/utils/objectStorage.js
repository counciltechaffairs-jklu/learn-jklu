/**
 * Optional Object Storage Abstraction (Supabase Storage REST API).
 * When SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and SUPABASE_STORAGE_BUCKET
 * are configured, binary payloads can be offloaded instead of stored as BYTEA.
 * Falls back cleanly to null when unconfigured (offline PGlite sandbox).
 */

const SUPABASE_URL = String(process.env.SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const SUPABASE_SERVICE_KEY = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const SUPABASE_BUCKET = String(process.env.SUPABASE_STORAGE_BUCKET || '').trim();

export function isObjectStorageConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY && SUPABASE_BUCKET);
}

function encodeStoragePath(objectKey) {
  return String(objectKey || '')
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

export async function uploadBinaryObject(objectKey, buffer, contentType = 'application/octet-stream') {
  if (!isObjectStorageConfigured() || !objectKey || !buffer) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${encodeStoragePath(objectKey)}`;
    const resp = await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        apikey: SUPABASE_SERVICE_KEY,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: buffer,
    });
    if (!resp.ok) return null;
    return { bucket: SUPABASE_BUCKET, key: objectKey };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function downloadBinaryObject(objectKey) {
  if (!isObjectStorageConfigured() || !objectKey) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const url = `${SUPABASE_URL}/storage/v1/object/${encodeURIComponent(SUPABASE_BUCKET)}/${encodeStoragePath(objectKey)}`;
    const resp = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
        apikey: SUPABASE_SERVICE_KEY,
      },
    });
    if (!resp.ok) return null;
    const arr = await resp.arrayBuffer();
    return Buffer.from(arr);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
