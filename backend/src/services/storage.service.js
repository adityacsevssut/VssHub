import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import AppError from '../utils/AppError.js';

const DEFAULT_MAX_BYTES = 300 * 1024;
const MAX_THUMBNAIL_BYTES = 380 * 1024;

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
