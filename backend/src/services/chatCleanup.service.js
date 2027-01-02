import { logger } from '../config/logger.js';
import ProjectModel from '../models/project.model.js';
import { deletePrivateStorageObjects, isStorageConfigured } from './storage.service.js';
import { emitChatTerminated } from './socket.service.js';

const IMAGE_CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // Every 30 minutes
const SESSION_SWEEP_INTERVAL_MS = 60 * 1000; // Every 1 minute for 40-min session auto-termination
const STARTUP_DELAY_MS = 15 * 1000;
const BATCH_LIMIT = 100;

let imageIntervalHandle = null;
let sessionIntervalHandle = null;
let startupTimerHandle = null;
let isCleanupRunning = false;
let isSessionSweepRunning = false;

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

/**
 * Automatically terminates completed project sessions 40 minutes after completion,
 * purges leftover private `chat/` files (never touching `project-zips/`), and notifies connected peers.
 */
export async function runExpiredSessionTermination() {
  if (isSessionSweepRunning) return { skipped: true, reason: 'already_running' };
  isSessionSweepRunning = true;
  let totalTerminated = 0;

  try {
    const { rows, pathsToDelete } = await ProjectModel.terminateExpiredSessions(50);
    if (rows.length > 0) {
      if (pathsToDelete.length > 0 && isStorageConfigured()) {
        await deletePrivateStorageObjects(pathsToDelete);
      }
      for (const row of rows) {
        emitChatTerminated(row);
      }
      totalTerminated = rows.length;
      logger.info({ terminatedSessions: totalTerminated }, 'Auto-terminated expired 40-minute project sessions');
    }
    return { terminatedSessions: totalTerminated };
  } catch (err) {
    logger.warn({ err: err?.message }, 'Expired 40m session termination sweep failed');
    return { terminatedSessions: totalTerminated, error: err?.message };
  } finally {
    isSessionSweepRunning = false;
  }
}

export function startChatImageCleanupScheduler() {
  if (imageIntervalHandle || sessionIntervalHandle || startupTimerHandle) return;

  startupTimerHandle = setTimeout(() => {
    startupTimerHandle = null;
    runExpiredChatImageCleanup().catch(() => {});
    runExpiredSessionTermination().catch(() => {});
  }, STARTUP_DELAY_MS);
  startupTimerHandle.unref?.();

  imageIntervalHandle = setInterval(() => {
    runExpiredChatImageCleanup().catch(() => {});
  }, IMAGE_CLEANUP_INTERVAL_MS);
  imageIntervalHandle.unref?.();

  sessionIntervalHandle = setInterval(() => {
    runExpiredSessionTermination().catch(() => {});
  }, SESSION_SWEEP_INTERVAL_MS);
  sessionIntervalHandle.unref?.();

  logger.info(
    { imageIntervalMinutes: IMAGE_CLEANUP_INTERVAL_MS / 60000, sessionSweepSeconds: SESSION_SWEEP_INTERVAL_MS / 1000 },
    '48h chat image & 40m session auto-termination schedulers started'
  );
}

export function stopChatImageCleanupScheduler() {
  if (startupTimerHandle) {
    clearTimeout(startupTimerHandle);
    startupTimerHandle = null;
  }
  if (imageIntervalHandle) {
    clearInterval(imageIntervalHandle);
    imageIntervalHandle = null;
  }
  if (sessionIntervalHandle) {
    clearInterval(sessionIntervalHandle);
    sessionIntervalHandle = null;
  }
}
