import { query } from '../config/db.js';
import { CACHE_TTL, cacheGetOrSet } from '../services/cache.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const { value: data, status } = await cacheGetOrSet(
    'stats:platform',
    CACHE_TTL.STATS,
    async () => {
      const { rows } = await query(
        `SELECT
           (SELECT COUNT(*)::int FROM users WHERE is_active = TRUE AND last_login_at IS NOT NULL) AS active_users,
           (SELECT COUNT(*)::int FROM student_feedbacks) AS feedback_count,
           (SELECT ROUND(AVG(rating)::numeric, 1) FROM student_feedbacks) AS avg_rating`
      );

      const row = rows[0] || {};
      const feedbackCount = Number(row.feedback_count ?? 0);
      const avgRating =
        row.avg_rating !== null && row.avg_rating !== undefined
          ? Number(row.avg_rating)
          : null;

      return {
        activeUsers: Number(row.active_users ?? 0),
        feedbackCount,
        avgRating,
      };
    }
  );

  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Platform stats loaded',
    data,
  });
});
