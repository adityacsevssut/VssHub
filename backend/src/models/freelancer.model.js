import { env } from '../config/env.js';
import { query, withTransaction } from '../config/db.js';
import { DOMAIN_TO_CATEGORY_MAP } from '../validators/freelancer.validator.js';
import {
  DEFAULT_USER_ORGANIZATION,
  computeStudentYearLabel,
  formatExperienceLabel,
} from '../utils/academicYear.js';

const FREELANCER_SELECT = `
  fp.id,
  fp.user_id,
  u.full_name,
  u.email AS owner_email,
  u.role AS owner_role,
  u.is_student,
  u.college,
  u.branch,
  u.year_of_study,
  u.admission_year,
  u.passout_year,
  u.stream,
  u.organization_name,
  u.years_of_experience,
  u.govt_id_type,
  fp.role_title,
  fp.domain,
  fp.role_count,
  fp.role_entries,
  fp.service_prices,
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
  fp.work_experiences,
  fp.rating,
  COALESCE(fr_agg.rating_count, 0)::int AS rating_count,
  fp.projects_count,
  fp.kudos_count,
  fp.is_active,
  fp.verification_status,
  fp.verified_at,
  fp.verification_note,
  fp.created_at,
  fp.updated_at
`;

const FREELANCER_RATING_JOIN = `
  LEFT JOIN (
    SELECT freelancer_id, COUNT(*)::int AS rating_count
    FROM freelancer_ratings
    GROUP BY freelancer_id
  ) fr_agg ON fr_agg.freelancer_id = fp.id
`;

export function serializeFreelancer(row, { includePrivate = false, viewerUserId = null } = {}) {
  if (!row) return null;
  const isStudentAccount = row.is_student !== false;
  const ownerRole = String(row.owner_role || '').trim().toLowerCase();
  const ownerEmail = String(row.owner_email || row.email || '').trim().toLowerCase();
  const isOwnerDeveloper =
    Boolean(ownerEmail) &&
    Array.isArray(env.DEVELOPER_EMAILS) &&
    env.DEVELOPER_EMAILS.includes(ownerEmail);
  const badgeVariant =
    isOwnerDeveloper ||
    ['admin', 'co_developer', 'manager', 'ambassador'].includes(ownerRole)
      ? 'staff'
      : isStudentAccount
        ? 'student'
        : 'user';
  const dynamicYear = isStudentAccount
    ? computeStudentYearLabel({
        admissionYear: row.admission_year,
        passoutYear: row.passout_year,
        fallbackYear: row.year_of_study || '',
      })
    : '';
  const organizationName = isStudentAccount
    ? ''
    : String(row.organization_name || '').trim() || DEFAULT_USER_ORGANIZATION;
  const yearsOfExperience =
    !isStudentAccount &&
    row.years_of_experience !== null &&
    row.years_of_experience !== undefined
      ? Number(row.years_of_experience)
      : null;
  const experienceLabel = !isStudentAccount
    ? formatExperienceLabel(yearsOfExperience)
    : '';
  const college = isStudentAccount
    ? row.college || 'University Campus'
    : organizationName;
  const yearBranch = isStudentAccount
    ? [dynamicYear, row.branch].filter(Boolean).join(' ') || row.stream || ''
    : experienceLabel;
  const responseTime = row.response_time || '~15m';
  const statusLabel = isStudentAccount ? 'On Campus' : 'Available';
  const ratingCount = Number(row.rating_count ?? 0);
  const rawRoleEntries = Array.isArray(row.role_entries) ? row.role_entries : [];
  const normalizedRoleEntries = rawRoleEntries
    .filter((entry) => entry && entry.domain && entry.role)
    .map((entry) => {
      const services = Array.isArray(entry.services)
        ? entry.services
            .filter((s) => s && s.name)
            .map((s) => ({
              name: String(s.name).trim(),
              price: Math.max(49, Number(s.price) || Number(row.starting_price) || 99),
            }))
        : [];
      const minPrice =
        services.length > 0
          ? Math.min(...services.map((s) => s.price))
          : Number(entry.startingPrice ?? row.starting_price) || 99;
      return {
        domain: String(entry.domain).trim(),
        categoryId:
          String(entry.categoryId || DOMAIN_TO_CATEGORY_MAP[entry.domain] || '').trim(),
        role: String(entry.role).trim(),
        bio: String(entry.bio || '').trim(),
        thumbnailUrl: String(entry.thumbnailUrl || '').trim(),
        services,
        startingPrice: minPrice,
      };
    });
  const servicePricesMap =
    row.service_prices && typeof row.service_prices === 'object' && !Array.isArray(row.service_prices)
      ? row.service_prices
      : {};
  const derivedRoleCount =
    normalizedRoleEntries.length > 0
      ? normalizedRoleEntries.length
      : Math.max(1, Number(row.role_count) || 1);

  const base = {
    id: row.id,
    isMine: Boolean(viewerUserId && row.user_id === viewerUserId),
    isStudent: isStudentAccount,
    ownerRole: ownerRole || (isStudentAccount ? 'student' : 'user'),
    isOwnerDeveloper,
    badgeVariant,
    name: row.full_name || 'FYVORA Creator',
    college,
    stream: row.stream || '',
    branch: yearBranch,
    year: dynamicYear,
    admissionYear:
      row.admission_year !== null && row.admission_year !== undefined
        ? Number(row.admission_year)
        : null,
    passoutYear:
      row.passout_year !== null && row.passout_year !== undefined
        ? Number(row.passout_year)
        : null,
    organizationName,
    yearsOfExperience,
    experienceLabel,
    govtIdType: includePrivate ? row.govt_id_type || '' : '',
    role: row.role_title,
    domain: row.domain,
    roleCount: derivedRoleCount,
    roleEntries: normalizedRoleEntries,
    servicePrices: servicePricesMap,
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
    status: statusLabel,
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
    workExperiences: Array.isArray(row.work_experiences)
      ? row.work_experiences
          .filter((w) => w && w.role && w.positionType)
          .map((w) => ({
            positionType: w.positionType === 'Job' ? 'Job' : 'Internship',
            role: String(w.role).trim(),
            company: String(w.company || '').trim(),
            startDate: String(w.startDate || '').trim(),
            isCurrent: Boolean(w.isCurrent),
            endDate: w.isCurrent ? null : w.endDate ? String(w.endDate).trim() : null,
          }))
      : [],
    verificationStatus: row.verification_status || 'pending',
    isVerified: row.verification_status === 'verified',
    verifiedAt: row.verified_at || null,
    verificationNote: row.verification_note || '',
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
  async listActive({ category = null, limit = 10, offset = 0 } = {}) {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 10)));
    const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));

    // Eliminates the separate COUNT(*) round-trip via COUNT(*) OVER() window function
    // and replaces per-row correlated rating subquery with a single LEFT JOIN aggregate.
    const [rowsRes, countsByCatRes] = await Promise.all([
      category
        ? query(
            `SELECT ${FREELANCER_SELECT}, COUNT(*) OVER()::int AS _full_count
             FROM freelancer_profiles fp
             INNER JOIN users u ON u.id = fp.user_id
             ${FREELANCER_RATING_JOIN}
             WHERE fp.is_active = TRUE
               AND fp.verification_status = 'verified'
               AND u.is_active = TRUE
               AND $1 = ANY(fp.custom_categories)
             ORDER BY fp.rating DESC, fp.projects_count DESC, fp.created_at DESC
             LIMIT $2 OFFSET $3`,
            [category, safeLimit, safeOffset]
          )
        : query(
            `SELECT ${FREELANCER_SELECT}, COUNT(*) OVER()::int AS _full_count
             FROM freelancer_profiles fp
             INNER JOIN users u ON u.id = fp.user_id
             ${FREELANCER_RATING_JOIN}
             WHERE fp.is_active = TRUE
               AND fp.verification_status = 'verified'
               AND u.is_active = TRUE
             ORDER BY fp.rating DESC, fp.projects_count DESC, fp.created_at DESC
             LIMIT $1 OFFSET $2`,
            [safeLimit, safeOffset]
          ),
      query(
        `SELECT cat_id, COUNT(*)::int AS cnt
         FROM freelancer_profiles fp
         INNER JOIN users u ON u.id = fp.user_id,
              unnest(fp.custom_categories) AS cat_id
         WHERE fp.is_active = TRUE
           AND fp.verification_status = 'verified'
           AND u.is_active = TRUE
         GROUP BY cat_id`
      ),
    ]);

    const counts = {};
    for (const r of countsByCatRes.rows) {
      counts[r.cat_id] = Number(r.cnt || 0);
    }

    let total = 0;
    if (rowsRes.rows.length > 0) {
      total = Number(rowsRes.rows[0]._full_count || 0);
    } else if (safeOffset > 0) {
      const fallbackCount = category
        ? await query(
            `SELECT COUNT(*)::int AS total
             FROM freelancer_profiles fp
             INNER JOIN users u ON u.id = fp.user_id
             WHERE fp.is_active = TRUE
               AND fp.verification_status = 'verified'
               AND u.is_active = TRUE
               AND $1 = ANY(fp.custom_categories)`,
            [category]
          )
        : await query(
            `SELECT COUNT(*)::int AS total
             FROM freelancer_profiles fp
             INNER JOIN users u ON u.id = fp.user_id
             WHERE fp.is_active = TRUE
               AND fp.verification_status = 'verified'
               AND u.is_active = TRUE`
          );
      total = Number(fallbackCount.rows[0]?.total || 0);
    }

    return {
      rows: rowsRes.rows,
      total,
      counts,
      limit: safeLimit,
      offset: safeOffset,
    };
  },

  async findById(id) {
    const { rows } = await query(
      `SELECT ${FREELANCER_SELECT}
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       ${FREELANCER_RATING_JOIN}
       WHERE fp.id = $1
         AND fp.is_active = TRUE
         AND fp.verification_status = 'verified'
         AND u.is_active = TRUE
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
       ${FREELANCER_RATING_JOIN}
       WHERE fp.user_id = $1
       LIMIT 1`,
      [userId]
    );
    return rows[0] || null;
  },

  async upsertProfile(userId, payload) {
    // Normalize multi-role entries strictly on server (never trust client category IDs or min prices)
    const rawEntries =
      Array.isArray(payload.roleEntries) && payload.roleEntries.length > 0
        ? payload.roleEntries
        : [
            {
              domain: payload.domain,
              role: payload.role,
              bio: '',
              services: (payload.customCoreSkills || []).map((name) => ({
                name,
                price: Number(payload.startingPrice) || 99,
              })),
            },
          ];

    const normalizedEntries = rawEntries.map((entry) => {
      const categoryId = DOMAIN_TO_CATEGORY_MAP[entry.domain];
      const services = (entry.services || []).map((s) => ({
        name: String(s.name).trim(),
        price: Math.max(49, Math.round(Number(s.price) || Number(payload.startingPrice) || 99)),
      }));
      const roleStartingPrice =
        services.length > 0
          ? Math.min(...services.map((s) => s.price))
          : Math.max(49, Math.round(Number(payload.startingPrice) || 99));
      return {
        domain: entry.domain,
        categoryId,
        role: String(entry.role).trim(),
        bio: String(entry.bio || '').trim(),
        thumbnailUrl: String(entry.thumbnailUrl || '').trim(),
        services,
        startingPrice: roleStartingPrice,
      };
    });

    const primary = normalizedEntries[0];
    const categories = Array.from(
      new Set(normalizedEntries.map((e) => e.categoryId).filter(Boolean))
    );
    const allCoreSkills = Array.from(
      new Set(normalizedEntries.flatMap((e) => e.services.map((s) => s.name)))
    );
    const servicePrices = {};
    for (const entry of normalizedEntries) {
      for (const svc of entry.services) {
        servicePrices[svc.name] = svc.price;
      }
    }
    const allPrices = normalizedEntries.flatMap((e) =>
      e.services.length > 0 ? e.services.map((s) => s.price) : [e.startingPrice]
    );
    const globalStartingPrice =
      allPrices.length > 0
        ? Math.min(...allPrices)
        : Math.max(49, Math.round(Number(payload.startingPrice) || 99));
    const primarySpecialistText =
      primary.services.map((s) => s.name).join(', ') || payload.specialistIn || '';

    const normalizedWorkExperiences = Array.isArray(payload.workExperiences)
      ? payload.workExperiences.map((w) => ({
          positionType: w.positionType === 'Job' ? 'Job' : 'Internship',
          role: String(w.role).trim(),
          company: String(w.company || '').trim(),
          startDate: String(w.startDate).trim(),
          isCurrent: Boolean(w.isCurrent),
          endDate: w.isCurrent ? null : w.endDate ? String(w.endDate).trim() : null,
        }))
      : [];

    return withTransaction(async (client) => {
      const upserted = await client.query(
        `INSERT INTO freelancer_profiles (
           user_id, role_title, domain, role_count, role_entries, service_prices,
           specialist_in, custom_categories, custom_core_skills,
           portfolio_url, telegram_url, linkedin_url,
           avatar_url, thumbnail_url, status, response_time, starting_price,
           bio, skills, work_experiences, rating, is_active, verification_status
         )
         VALUES (
           $1, $2, $3, $4, $5::jsonb, $6::jsonb,
           $7, $8, $9,
           $10, $11, $12,
           $13, $14, 'On Campus', $15, $16,
           $17, $18, $19::jsonb, 5.0, TRUE, 'pending'
         )
         ON CONFLICT (user_id) DO UPDATE SET
           role_title = EXCLUDED.role_title,
           domain = EXCLUDED.domain,
           role_count = EXCLUDED.role_count,
           role_entries = EXCLUDED.role_entries,
           service_prices = EXCLUDED.service_prices,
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
           work_experiences = EXCLUDED.work_experiences,
           is_active = TRUE,
           verification_status = CASE
             WHEN freelancer_profiles.verification_status = 'verified' THEN 'verified'
             ELSE 'pending'
           END,
           verified_by = CASE
             WHEN freelancer_profiles.verification_status = 'verified' THEN freelancer_profiles.verified_by
             ELSE NULL
           END,
           verified_at = CASE
             WHEN freelancer_profiles.verification_status = 'verified' THEN freelancer_profiles.verified_at
             ELSE NULL
           END,
           verification_note = CASE
             WHEN freelancer_profiles.verification_status = 'verified' THEN freelancer_profiles.verification_note
             ELSE NULL
           END
         RETURNING id`,
        [
          userId,
          primary.role,
          primary.domain,
          normalizedEntries.length,
          JSON.stringify(normalizedEntries),
          JSON.stringify(servicePrices),
          primarySpecialistText || null,
          categories,
          allCoreSkills,
          payload.portfolioUrl || null,
          payload.telegramUrl || null,
          payload.linkedinUrl || null,
          payload.avatarUrl || null,
          primary.thumbnailUrl || payload.thumbnailUrl || null,
          payload.responseTime || '~15m',
          globalStartingPrice,
          payload.bio,
          payload.skills || [],
          JSON.stringify(normalizedWorkExperiences),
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
         ${FREELANCER_RATING_JOIN}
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
