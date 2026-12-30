import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import AppError from '../utils/AppError.js';

const DEFAULT_MAX_BYTES = 300 * 1024;
const MAX_THUMBNAIL_BYTES = 380 * 1024;
const MAX_ZIP_BYTES = 25 * 1024 * 1024;

function sanitizeZipFileName(rawName) {
  const base = String(rawName || 'resource.zip')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
  const withoutExt = base.replace(/\.zip$/i, '') || 'resource';
  return `${withoutExt}.zip`;
}

function resolveSupabaseStorageUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('/storage/v1/')) return `${env.SUPABASE_URL}${value}`;
  if (value.startsWith('/object/')) return `${env.SUPABASE_URL}/storage/v1${value}`;
  return `${env.SUPABASE_URL}/storage/v1/${value.replace(/^\/+/, '')}`;
}

function buildStorageHeaders(extra = {}) {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  const headers = {
    apikey: key,
    ...extra,
  };
  // Legacy service_role keys are JWTs; new sb_secret_ keys authenticate via `apikey`
  if (key && key.split('.').length === 3) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export function isStorageConfigured() {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * Verifies real image magic bytes — never trusts client-declared MIME type alone.
 */
function detectImageFormat(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  return null;
}

export function parseImageDataUrl(dataUrl, maxBytes = DEFAULT_MAX_BYTES) {
  const raw = String(dataUrl || '').trim();
  const match = raw.match(/^data:image\/(webp|jpeg|jpg|png);base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) {
    throw new AppError(
      'Please upload a valid JPG, PNG, or WebP image.',
      400,
      'INVALID_IMAGE_FORMAT'
    );
  }
  const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0) {
    throw new AppError('Image file is empty.', 400, 'EMPTY_IMAGE');
  }
  if (buffer.length > maxBytes) {
    throw new AppError(
      'Compressed image is still too large. Please choose a smaller image.',
      413,
      'IMAGE_TOO_LARGE'
    );
  }

  const detected = detectImageFormat(buffer);
  if (!detected) {
    throw new AppError(
      'Uploaded file is not a valid image.',
      400,
      'INVALID_IMAGE_SIGNATURE'
    );
  }

  return { buffer, ...detected };
}

async function uploadFreelancerMedia({ userId, folder, dataUrl, maxBytes, label }) {
  if (!isStorageConfigured()) {
    logger.warn('Supabase Storage is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    throw new AppError(
      'Image upload is temporarily under maintenance. Please try again shortly.',
      503,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  const { buffer, mimeType, ext } = parseImageDataUrl(dataUrl, maxBytes);
  const bucket = env.SUPABASE_STORAGE_BUCKET;
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const objectPath = `${folder}/${userId}/${uniqueName}`;
  const uploadUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: buildStorageHeaders({
        'Content-Type': mimeType,
        'x-upsert': 'true',
        'cache-control': '31536000',
      }),
      body: buffer,
      signal: controller.signal,
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      logger.error(
        { status: res.status, bucket, folder, body: bodyText.slice(0, 300) },
        `Supabase Storage ${label} upload failed`
      );
      throw new AppError(
        `Could not upload ${label} right now. Please try again shortly.`,
        502,
        'STORAGE_UPLOAD_FAILED'
      );
    }
  } finally {
    clearTimeout(timeout);
  }

  const publicUrl = `${env.SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath}`;
  return {
    publicUrl,
    storagePath: objectPath,
    sizeBytes: buffer.length,
    mimeType,
  };
}

export async function uploadFreelancerAvatar({ userId, dataUrl }) {
  const result = await uploadFreelancerMedia({
    userId,
    folder: 'avatars',
    dataUrl,
    maxBytes: DEFAULT_MAX_BYTES,
    label: 'profile picture',
  });
  return {
    avatarUrl: result.publicUrl,
    storagePath: result.storagePath,
    sizeBytes: result.sizeBytes,
    mimeType: result.mimeType,
  };
}

export async function uploadFreelancerThumbnail({ userId, dataUrl }) {
  const result = await uploadFreelancerMedia({
    userId,
    folder: 'thumbnails',
    dataUrl,
    maxBytes: MAX_THUMBNAIL_BYTES,
    label: 'service thumbnail',
  });
  return {
    thumbnailUrl: result.publicUrl,
    storagePath: result.storagePath,
    sizeBytes: result.sizeBytes,
    mimeType: result.mimeType,
  };
}

export async function uploadProductImage({ userId, dataUrl }) {
  const result = await uploadFreelancerMedia({
    userId,
    folder: 'products',
    dataUrl,
    maxBytes: MAX_THUMBNAIL_BYTES,
    label: 'product image',
  });
  return {
    imageUrl: result.publicUrl,
    storagePath: result.storagePath,
    sizeBytes: result.sizeBytes,
    mimeType: result.mimeType,
  };
}

export async function deleteFreelancerAvatarObject(storagePath) {
  if (!storagePath || !isStorageConfigured()) return;
  const bucket = env.SUPABASE_STORAGE_BUCKET;
  const deleteUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    await fetch(deleteUrl, {
      method: 'DELETE',
      headers: buildStorageHeaders(),
      signal: controller.signal,
    });
  } catch (err) {
    logger.warn({ err: err?.message, storagePath }, 'Failed to clean up old storage object');
  } finally {
    clearTimeout(timeout);
  }
}

async function listStorageFolderPaths(folder, userId) {
  const bucket = env.SUPABASE_STORAGE_BUCKET;
  const prefix = `${folder}/${userId}`;
  const listUrl = `${env.SUPABASE_URL}/storage/v1/object/list/${encodeURIComponent(bucket)}`;
  const collected = [];
  const limit = 100;
  let offset = 0;

  while (true) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let res;
    try {
      res = await fetch(listUrl, {
        method: 'POST',
        headers: buildStorageHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          prefix,
          limit,
          offset,
          sortBy: { column: 'name', order: 'asc' },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      logger.warn(
        { status: res.status, folder, body: bodyText.slice(0, 200) },
        'Failed to list user storage objects for deletion'
      );
      break;
    }

    const entries = await res.json().catch(() => []);
    if (!Array.isArray(entries) || entries.length === 0) break;

    for (const entry of entries) {
      if (entry?.name && entry?.id) {
        collected.push(`${prefix}/${entry.name}`);
      }
    }

    if (entries.length < limit) break;
    offset += limit;
  }

  return collected;
}

/**
 * Deletes every avatar and thumbnail file uploaded by a user (including older replacements).
 */
export async function deleteUserStorageObjects({ userId, extraPaths = [] } = {}) {
  if (!userId || !isStorageConfigured()) {
    return { deletedCount: 0, skipped: true };
  }

  const paths = new Set(
    (Array.isArray(extraPaths) ? extraPaths : [])
      .map((p) => String(p || '').trim())
      .filter(Boolean)
  );

  try {
    const [avatarPaths, thumbPaths] = await Promise.all([
      listStorageFolderPaths('avatars', userId),
      listStorageFolderPaths('thumbnails', userId),
    ]);
    for (const p of avatarPaths) paths.add(p);
    for (const p of thumbPaths) paths.add(p);
  } catch (err) {
    logger.warn({ err: err?.message, userId }, 'Error scanning user storage folders');
  }

  const allPaths = Array.from(paths);
  if (allPaths.length === 0) {
    return { deletedCount: 0, skipped: false };
  }

  const bucket = env.SUPABASE_STORAGE_BUCKET;
  const batchDeleteUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}`;
  let deletedCount = 0;

  for (let i = 0; i < allPaths.length; i += 100) {
    const batch = allPaths.slice(i, i + 100);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(batchDeleteUrl, {
        method: 'DELETE',
        headers: buildStorageHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefixes: batch }),
        signal: controller.signal,
      });
      if (res.ok) {
        deletedCount += batch.length;
      } else {
        const bodyText = await res.text().catch(() => '');
        logger.warn(
          { status: res.status, count: batch.length, body: bodyText.slice(0, 200) },
          'Batch storage delete failed, falling back to single-object delete'
        );
        for (const p of batch) {
          await deleteFreelancerAvatarObject(p);
          deletedCount += 1;
        }
      }
    } catch (err) {
      logger.warn({ err: err?.message }, 'Batch storage delete request failed');
      for (const p of batch) {
        await deleteFreelancerAvatarObject(p);
        deletedCount += 1;
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  return { deletedCount, skipped: false };
}

/**
 * Generates a short-lived signed upload URL for the private ZIP bucket (`fyvora-files`).
 * Lets the browser stream compressed ZIP archives directly to Supabase Storage without hitting API body limits.
 */
export async function createSignedProductZipUploadUrl({
  userId,
  fileName,
  sizeBytes,
}) {
  if (!isStorageConfigured()) {
    logger.warn('Supabase Storage is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    throw new AppError(
      'ZIP upload is temporarily under maintenance. Please try again shortly.',
      503,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  const numericSize = Number(sizeBytes);
  if (!Number.isFinite(numericSize) || numericSize <= 0 || numericSize > MAX_ZIP_BYTES) {
    throw new AppError(
      'ZIP file must be between 1 byte and 25 MB.',
      413,
      'ZIP_TOO_LARGE'
    );
  }

  const safeFileName = sanitizeZipFileName(fileName);
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.zip`;
  const storagePath = `products/${userId}/${uniqueName}`;
  const bucket = env.SUPABASE_PRIVATE_BUCKET;
  const endpoint = `${env.SUPABASE_URL}/storage/v1/object/upload/sign/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: buildStorageHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({}),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  const payload = await res.json().catch(() => null);
  const signedPath = payload?.url || payload?.signedURL || '';
  if (!res.ok || !signedPath) {
    logger.error(
      { status: res.status, bucket, message: payload?.message || payload?.error },
      'Failed to create signed ZIP upload URL'
    );
    throw new AppError(
      'Could not prepare ZIP upload right now. Please try again shortly.',
      502,
      'STORAGE_SIGN_FAILED'
    );
  }

  return {
    signedUrl: resolveSupabaseStorageUrl(signedPath),
    storagePath,
    fileName: safeFileName,
    sizeBytes: numericSize,
    maxBytes: MAX_ZIP_BYTES,
  };
}

/**
 * Generates a short-lived signed download URL for an authorized user to download a private product ZIP.
 */
export async function createSignedProductZipDownloadUrl({
  storagePath,
  fileName,
  expiresIn = 600,
}) {
  if (!storagePath || !isStorageConfigured()) {
    throw new AppError(
      'Download service is temporarily under maintenance. Please try again shortly.',
      503,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  const safeFileName = sanitizeZipFileName(fileName);
  const bucket = env.SUPABASE_PRIVATE_BUCKET;
  const endpoint = `${env.SUPABASE_URL}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: buildStorageHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ expiresIn }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  const payload = await res.json().catch(() => null);
  const signedPath = payload?.signedURL || payload?.url || '';
  if (!res.ok || !signedPath) {
    logger.error(
      { status: res.status, bucket, storagePath, message: payload?.message || payload?.error },
      'Failed to create signed ZIP download URL'
    );
    throw new AppError(
      'Could not generate download link right now. Please try again shortly.',
      502,
      'STORAGE_SIGN_FAILED'
    );
  }

  const resolvedUrl = new URL(resolveSupabaseStorageUrl(signedPath));
  resolvedUrl.searchParams.set('download', safeFileName);
  return {
    downloadUrl: resolvedUrl.toString(),
    fileName: safeFileName,
    expiresIn,
  };
}

export async function deletePrivateStorageObject(storagePath) {
  if (!storagePath || !isStorageConfigured()) return;
  const bucket = env.SUPABASE_PRIVATE_BUCKET;
  const deleteUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    await fetch(deleteUrl, {
      method: 'DELETE',
      headers: buildStorageHeaders(),
      signal: controller.signal,
    });
  } catch (err) {
    logger.warn({ err: err?.message, storagePath }, 'Failed to clean up private ZIP object');
  } finally {
    clearTimeout(timeout);
  }
}

const MAX_STUDENT_ID_BYTES = 450 * 1024;

/**
 * Uploads a compressed Student ID card image into the private `student-ids` bucket.
 * Never returns a public URL — only a storage path and short-lived signed view URL.
 */
export async function uploadPrivateStudentId({ userId, dataUrl }) {
  if (!isStorageConfigured()) {
    logger.warn('Supabase Storage is missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    throw new AppError(
      'Student ID upload is temporarily under maintenance. Please try again shortly.',
      503,
      'STORAGE_NOT_CONFIGURED'
    );
  }

  const { buffer, mimeType, ext } = parseImageDataUrl(dataUrl, MAX_STUDENT_ID_BYTES);
  const bucket = env.SUPABASE_STUDENT_ID_BUCKET;
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  const storagePath = `student-ids/${userId}/${uniqueName}`;
  const uploadUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: buildStorageHeaders({
        'Content-Type': mimeType,
        'x-upsert': 'true',
        'cache-control': '3600',
      }),
      body: buffer,
      signal: controller.signal,
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      logger.error(
        { status: res.status, bucket, body: bodyText.slice(0, 300) },
        'Supabase Storage private Student ID upload failed'
      );
      throw new AppError(
        'Could not upload Student ID card right now. Please try again shortly.',
        502,
        'STORAGE_UPLOAD_FAILED'
      );
    }
  } finally {
    clearTimeout(timeout);
  }

  const signedPreviewUrl = await createSignedStudentIdViewUrl({
    storagePath,
    expiresIn: 900,
  });

  return {
    storagePath,
    signedPreviewUrl,
    sizeBytes: buffer.length,
    mimeType,
  };
}

/**
 * Generates a short-lived signed view URL for the owning student's private ID card.
 */
export async function createSignedStudentIdViewUrl({ storagePath, expiresIn = 900 }) {
  if (!storagePath || !isStorageConfigured()) return '';
  const bucket = env.SUPABASE_STUDENT_ID_BUCKET;
  const endpoint = `${env.SUPABASE_URL}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: buildStorageHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ expiresIn }),
      signal: controller.signal,
    });
    if (!res.ok) return '';
    const payload = await res.json().catch(() => null);
    const signedPath = payload?.signedURL || payload?.url || '';
    return signedPath ? resolveSupabaseStorageUrl(signedPath) : '';
  } catch (err) {
    logger.warn({ err: err?.message }, 'Failed to sign Student ID preview URL');
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function deletePrivateStudentIdObject(storagePath) {
  if (!storagePath || !isStorageConfigured()) return;
  const bucket = env.SUPABASE_STUDENT_ID_BUCKET;
  const deleteUrl = `${env.SUPABASE_URL}/storage/v1/object/${encodeURIComponent(bucket)}/${storagePath}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    await fetch(deleteUrl, {
      method: 'DELETE',
      headers: buildStorageHeaders(),
      signal: controller.signal,
    });
  } catch (err) {
    logger.warn({ err: err?.message, storagePath }, 'Failed to clean up private Student ID object');
  } finally {
    clearTimeout(timeout);
  }
}
