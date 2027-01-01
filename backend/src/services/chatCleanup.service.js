import { logger } from '../config/logger.js';
import ProjectModel from '../models/project.model.js';
import { deletePrivateStorageObjects, isStorageConfigured } from './storage.service.js';

const CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // Every 30 minutes
const STARTUP_DELAY_MS = 15 * 1000; // Run shortly after server boot without slowing startup
const BATCH_LIMIT = 100;

let intervalHandle = null;
let startupTimerHandle = null;
let isCleanupRunning = false;

/**
 * Deletes chat images older than 48 hours from Supabase Storage (`fyvora-files`)
 * and marks their DB records as deleted so threads show an expiry placeholder instead of broken links.
 */
export async function runExpiredChatImageCleanup() {
  if (isCleanupRunning) return { skipped: true, reason: 'already_running' };
  isCleanupRunning = true;
  let totalDeleted = 0;

  try {
    for (let batchIdx = 0; batchIdx < 5; batchIdx += 1) {
      const expiredRows = await ProjectModel.findExpiredChatImages(BATCH_LIMIT);
      if (!expiredRows.length) break;

      const paths = expiredRows
        .map((r) => r.attachment_storage_path)
        .filter(Boolean);

      if (paths.length > 0 && isStorageConfigured()) {
        await deletePrivateStorageObjects(paths);
      }

      const ids = expiredRows.map((r) => r.id);
      const marked = await ProjectModel.markAttachmentsDeleted(ids);
      totalDeleted += marked;

      if (expiredRows.length < BATCH_LIMIT) break;
    }

    if (totalDeleted > 0) {
      logger.info({ deletedImages: totalDeleted }, 'Auto-deleted expired 48h chat images');
    }
    return { deletedImages: totalDeleted };
  } catch (err) {
    logger.warn({ err: err?.message }, 'Expired chat image cleanup pass failed');
    return { deletedImages: totalDeleted, error: err?.message };
  } finally {
    isCleanupRunning = false;
  }
}

export function startChatImageCleanupScheduler() {
  if (intervalHandle || startupTimerHandle) return;

  startupTimerHandle = setTimeout(() => {
    startupTimerHandle = null;
    runExpiredChatImageCleanup().catch(() => {});
  }, STARTUP_DELAY_MS);
  startupTimerHandle.unref?.();

  intervalHandle = setInterval(() => {
    runExpiredChatImageCleanup().catch(() => {});
  }, CLEANUP_INTERVAL_MS);
  intervalHandle.unref?.();

  logger.info(
    { intervalMinutes: CLEANUP_INTERVAL_MS / 60000 },
    '48h chat image auto-deletion scheduler started'
  );
}

export function stopChatImageCleanupScheduler() {
  if (startupTimerHandle) {
    clearTimeout(startupTimerHandle);
    startupTimerHandle = null;
  }
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
