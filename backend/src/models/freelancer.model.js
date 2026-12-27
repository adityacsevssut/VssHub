import { query, withTransaction } from '../config/db.js';
import { DOMAIN_TO_CATEGORY_MAP } from '../validators/freelancer.validator.js';

const FREELANCER_SELECT = `
  fp.id,
  fp.user_id,
  u.full_name,
  u.college,
  u.branch,
  u.year_of_study,
  u.stream,
  fp.role_title,
  fp.domain,
  fp.specialist_in,
  fp.custom_categories,
  fp.custom_core_skills,
  fp.portfolio_url,
  fp.telegram_url,
  fp.linkedin_url,
  fp.avatar_url,
  fp.avatar_storage_path,
  fp.thumbnail_url,
  fp.thumbnail_storage_path,
  fp.status,
  fp.response_time,
  fp.starting_price,
  fp.bio,
  fp.skills,
  fp.achievements,
  fp.rating,
  (SELECT COUNT(*)::int FROM freelancer_ratings fr WHERE fr.freelancer_id = fp.id) AS rating_count,
  fp.projects_count,
  fp.kudos_count,
  fp.is_active,
  fp.created_at,
  fp.updated_at
`;

export function serializeFreelancer(row, { includePrivate = false, viewerUserId = null } = {}) {
  if (!row) return null;
  const college = row.college || 'University Campus';
  const yearBranch = [row.year_of_study, row.branch].filter(Boolean).join(' ') || row.stream || '';
  const responseTime = row.response_time || '~15m';
  const ratingCount = Number(row.rating_count ?? 0);
  const base = {
    id: row.id,
    isMine: Boolean(viewerUserId && row.user_id === viewerUserId),
    name: row.full_name || 'University Student',
    college,
    stream: row.stream || '',
    branch: yearBranch,
    role: row.role_title,
    domain: row.domain,
    specialistIn: row.specialist_in || '',
    customCategories: Array.isArray(row.custom_categories) ? row.custom_categories : [],
    customCoreSkills: Array.isArray(row.custom_core_skills) ? row.custom_core_skills : [],
    portfolioUrl: row.portfolio_url || '',
    telegramUrl: row.telegram_url || '',
    linkedinUrl: row.linkedin_url || '',
    avatar: row.avatar_url || '',
    avatarUrl: row.avatar_url || '',
    thumbnail: row.thumbnail_url || '',
    thumbnailUrl: row.thumbnail_url || '',
    status: 'On Campus',
    responseTime,
    hostel: `${college} • Replies in ${responseTime}`,
    price: `₹${Number(row.starting_price) || 99}`,
    lowestProjectCost: Number(row.starting_price) || 99,
    rating: Number(row.rating ?? 5.0),
    ratingCount,
    projects: Number(row.projects_count ?? 0),
    kudos: Number(row.kudos_count ?? 0),
    bio: row.bio || '',
    skills: Array.isArray(row.skills) ? row.skills : [],
    achievements: Array.isArray(row.achievements) ? row.achievements : [],
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
  if (includePrivate) {
    base.userId = row.user_id;
    base.avatarStoragePath = row.avatar_storage_path || null;
    base.thumbnailStoragePath = row.thumbnail_storage_path || null;
  }
  return base;
}

const FreelancerModel = {
  async listActive({ category = null } = {}) {
    if (category) {
      const { rows } = await query(
        `SELECT ${FREELANCER_SELECT}
         FROM freelancer_profiles fp
         INNER JOIN users u ON u.id = fp.user_id
         WHERE fp.is_active = TRUE
           AND u.is_active = TRUE
           AND $1 = ANY(fp.custom_categories)
         ORDER BY fp.rating DESC, fp.projects_count DESC, fp.created_at DESC`,
        [category]
      );
      return rows;
    }

    const { rows } = await query(
      `SELECT ${FREELANCER_SELECT}
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.is_active = TRUE AND u.is_active = TRUE
       ORDER BY fp.rating DESC, fp.projects_count DESC, fp.created_at DESC`
    );
    return rows;
  },

  async findById(id) {
    const { rows } = await query(
      `SELECT ${FREELANCER_SELECT}
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND fp.is_active = TRUE AND u.is_active = TRUE
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findByUserId(userId) {
    const { rows } = await query(
      `SELECT ${FREELANCER_SELECT}
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.user_id = $1
       LIMIT 1`,
      [userId]
    );
    return rows[0] || null;
  },

  async upsertProfile(userId, payload) {
    // Derive category strictly on server from validated domain (never trust client category IDs)
    const authoritativeCategory = DOMAIN_TO_CATEGORY_MAP[payload.domain];
    const categories = authoritativeCategory ? [authoritativeCategory] : [];

    return withTransaction(async (client) => {
      const upserted = await client.query(
        `INSERT INTO freelancer_profiles (
           user_id, role_title, domain, specialist_in,
           custom_categories, custom_core_skills,
           portfolio_url, telegram_url, linkedin_url,
           avatar_url, thumbnail_url, status, response_time, starting_price,
           bio, skills, achievements, rating, is_active
         )
         VALUES (
           $1, $2, $3, $4,
           $5, $6,
           $7, $8, $9,
           $10, $11, 'On Campus', $12, $13,
           $14, $15, $16, 5.0, TRUE
         )
         ON CONFLICT (user_id) DO UPDATE SET
           role_title = EXCLUDED.role_title,
           domain = EXCLUDED.domain,
           specialist_in = EXCLUDED.specialist_in,
           custom_categories = EXCLUDED.custom_categories,
           custom_core_skills = EXCLUDED.custom_core_skills,
           portfolio_url = EXCLUDED.portfolio_url,
           telegram_url = EXCLUDED.telegram_url,
           linkedin_url = EXCLUDED.linkedin_url,
           avatar_url = COALESCE(NULLIF(EXCLUDED.avatar_url, ''), freelancer_profiles.avatar_url),
           thumbnail_url = COALESCE(NULLIF(EXCLUDED.thumbnail_url, ''), freelancer_profiles.thumbnail_url),
           status = 'On Campus',
           response_time = EXCLUDED.response_time,
           starting_price = EXCLUDED.starting_price,
           bio = EXCLUDED.bio,
           skills = EXCLUDED.skills,
           achievements = EXCLUDED.achievements,
           is_active = TRUE
         RETURNING id`,
        [
          userId,
          payload.role,
          payload.domain,
          payload.specialistIn || null,
          categories,
          payload.customCoreSkills || [],
          payload.portfolioUrl || null,
          payload.telegramUrl || null,
          payload.linkedinUrl || null,
          payload.avatarUrl || null,
          payload.thumbnailUrl || null,
          payload.responseTime || '~15m',
          payload.startingPrice,
          payload.bio,
          payload.skills || [],
          payload.achievements || [],
        ]
      );

      await client.query(
        `UPDATE users
         SET role = CASE WHEN role = 'admin' THEN 'admin' ELSE 'freelancer' END
         WHERE id = $1`,
        [userId]
      );

      const { rows } = await client.query(
        `SELECT ${FREELANCER_SELECT}
         FROM freelancer_profiles fp
         INNER JOIN users u ON u.id = fp.user_id
         WHERE fp.id = $1
         LIMIT 1`,
        [upserted.rows[0].id]
      );
      return rows[0];
    });
  },

  async updateAvatar(userId, { avatarUrl, storagePath }) {
    const { rows } = await query(
      `UPDATE freelancer_profiles
       SET avatar_url = $2,
           avatar_storage_path = $3
       WHERE user_id = $1
       RETURNING id, avatar_url, avatar_storage_path`,
      [userId, avatarUrl, storagePath]
    );
    return rows[0] || null;
  },

  async updateThumbnail(userId, { thumbnailUrl, storagePath }) {
    const { rows } = await query(
      `UPDATE freelancer_profiles
       SET thumbnail_url = $2,
           thumbnail_storage_path = $3
       WHERE user_id = $1
       RETURNING id, thumbnail_url, thumbnail_storage_path`,
      [userId, thumbnailUrl, storagePath]
    );
    return rows[0] || null;
  },

  async updateResponseTime(userId, responseTime) {
    const { rows } = await query(
      `UPDATE freelancer_profiles
       SET status = 'On Campus',
           response_time = $2
       WHERE user_id = $1
       RETURNING id`,
      [userId, responseTime]
    );
    if (!rows[0]) return null;
    return this.findByUserId(userId);
  },

  async submitRating({ freelancerId, reviewerUserId, projectRef, rating, reviewText = '' }) {
    return withTransaction(async (client) => {
      const inserted = await client.query(
        `INSERT INTO freelancer_ratings (
           freelancer_id, reviewer_user_id, project_ref, rating, review_text
         )
         VALUES ($1, $2, $3, $4, NULLIF($5, ''))
         RETURNING id, freelancer_id, project_ref, rating, review_text, created_at`,
        [freelancerId, reviewerUserId, projectRef.trim(), rating, String(reviewText || '').trim()]
      );

      const recalculated = await client.query(
        `UPDATE freelancer_profiles
         SET rating = (
               SELECT ROUND(((5.0 + COALESCE(SUM(fr.rating), 0)) / (1 + COUNT(*)))::numeric, 1)
               FROM freelancer_ratings fr
               WHERE fr.freelancer_id = $1
             ),
             projects_count = GREATEST(projects_count, (
               SELECT COUNT(DISTINCT fr.project_ref)::int
               FROM freelancer_ratings fr
               WHERE fr.freelancer_id = $1
             ))
         WHERE id = $1
         RETURNING id, rating, projects_count,
           (SELECT COUNT(*)::int FROM freelancer_ratings fr WHERE fr.freelancer_id = $1) AS rating_count`,
        [freelancerId]
      );

      return {
        submitted: inserted.rows[0],
        stats: {
          rating: Number(recalculated.rows[0]?.rating ?? 5.0),
          ratingCount: Number(recalculated.rows[0]?.rating_count ?? 1),
          projectsCount: Number(recalculated.rows[0]?.projects_count ?? 1),
        },
      };
    });
  },

  async listMyRatings(reviewerUserId) {
    const { rows } = await query(
      `SELECT freelancer_id, project_ref, rating, review_text, created_at
       FROM freelancer_ratings
       WHERE reviewer_user_id = $1
       ORDER BY created_at DESC`,
      [reviewerUserId]
    );
    return rows.map((r) => ({
      freelancerId: r.freelancer_id,
      projectRef: r.project_ref,
      rating: Number(r.rating),
      reviewText: r.review_text || '',
      createdAt: r.created_at,
    }));
  },

  async listPublicReviews(limit = 20) {
    const { rows } = await query(
      `SELECT
         fr.id,
         fr.rating,
         fr.review_text,
         fr.created_at,
         u.full_name AS reviewer_name,
         u.year_of_study,
         u.branch,
         u.college,
         fp.role_title AS freelancer_role,
         fu.full_name AS freelancer_name
       FROM freelancer_ratings fr
       INNER JOIN users u ON u.id = fr.reviewer_user_id
       INNER JOIN freelancer_profiles fp ON fp.id = fr.freelancer_id
       INNER JOIN users fu ON fu.id = fp.user_id
       WHERE fr.review_text IS NOT NULL AND char_length(trim(fr.review_text)) > 0
       ORDER BY fr.created_at DESC
       LIMIT $1`,
      [limit]
    );
    return rows.map((r) => ({
      id: r.id,
      name: r.reviewer_name || 'Student',
      meta: [
        [r.year_of_study, r.branch].filter(Boolean).join(' '),
        r.college,
      ]
        .filter(Boolean)
        .join(' · ') || 'Campus Student',
      rating: Number(r.rating),
      avatar: '',
      quote: r.review_text,
      freelancerName: r.freelancer_name,
      freelancerRole: r.freelancer_role,
      createdAt: r.created_at,
    }));
  },
};

export default FreelancerModel;
