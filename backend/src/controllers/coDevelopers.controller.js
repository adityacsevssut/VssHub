import { query } from '../config/db.js';
import { serializeFreelancer } from '../models/freelancer.model.js';
import { cacheInvalidatePrefix } from '../services/cache.service.js';
import { createSignedStudentIdViewUrl } from '../services/storage.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashPassword } from '../utils/password.js';

const USER_APP_SELECT = `
  fp.id,
  fp.user_id,
  u.email,
  u.email AS owner_email,
  u.role AS owner_role,
  u.full_name,
  u.is_student,
  u.college,
  u.branch,
  u.year_of_study,
  u.admission_year,
  u.passout_year,
  u.stream,
  u.organization_name,
  u.years_of_experience,
  (u.student_id_storage_path IS NOT NULL) AS has_govt_id,
  u.student_id_storage_path,
  u.student_id_uploaded_at,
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
  (SELECT COUNT(*)::int FROM freelancer_ratings fr WHERE fr.freelancer_id = fp.id) AS rating_count,
  fp.projects_count,
  fp.kudos_count,
  fp.is_active,
  fp.verification_status,
  fp.verified_at,
  fp.verification_note,
  fp.created_at,
  fp.updated_at
`;

function serializeStaffAccount(row, extras = {}) {
  return {
    id: row.id,
    fullName: row.full_name,
    name: row.full_name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null,
    ...extras,
  };
}

function serializeUserApplication(row, { govtIdPreviewUrl = '' } = {}) {
  const base = serializeFreelancer(row, { includePrivate: true });
  return {
    ...base,
    email: row.email || '',
    hasGovtId: Boolean(row.has_govt_id),
    govtIdType: row.govt_id_type || 'Government ID',
    govtIdUploadedAt: row.student_id_uploaded_at || null,
    govtIdPreviewUrl,
  };
}

/* ==================== DEVELOPER-ONLY CO-DEVELOPER MANAGEMENT ==================== */

export const listCoDevelopers = asyncHandler(async (_req, res) => {
  const [coDevRes, countsRes, mgrCountRes] = await Promise.all([
    query(
      `SELECT id, full_name, email, role, is_active, last_login_at, created_at
       FROM users
       WHERE role = 'co_developer'
       ORDER BY created_at DESC`
    ),
    query(
      `SELECT
         COALESCE(SUM(CASE WHEN fp.verification_status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending,
         COALESCE(SUM(CASE WHEN fp.verification_status = 'verified' THEN 1 ELSE 0 END), 0)::int AS verified,
         COALESCE(SUM(CASE WHEN fp.verification_status = 'rejected' THEN 1 ELSE 0 END), 0)::int AS rejected
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.is_active = TRUE
         AND u.is_active = TRUE
         AND u.is_student = FALSE`
    ),
    query(
      `SELECT COUNT(*)::int AS cnt FROM users WHERE role = 'manager'`
    ),
  ]);

  const queueCounts = countsRes.rows[0] || { pending: 0, verified: 0, rejected: 0 };

  sendSuccess(res, {
    message: 'Co-Developers loaded',
    data: {
      coDevelopers: coDevRes.rows.map((row) =>
        serializeStaffAccount(row, {
          pendingCount: Number(queueCounts.pending || 0),
          verifiedCount: Number(queueCounts.verified || 0),
          rejectedCount: Number(queueCounts.rejected || 0),
        })
      ),
      queueCounts: {
        pending: Number(queueCounts.pending || 0),
        verified: Number(queueCounts.verified || 0),
        rejected: Number(queueCounts.rejected || 0),
      },
      managerCount: Number(mgrCountRes.rows[0]?.cnt || 0),
    },
  });
});

export const createCoDeveloper = asyncHandler(async (req, res) => {
  const fullName = req.body.fullName.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;

  const emailCheck = await query(
    `SELECT id FROM users WHERE email = $1 LIMIT 1`,
    [email]
  );
  if (emailCheck.rows[0]) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    const { rows } = await query(
      `INSERT INTO users (
         email, password_hash, full_name, role, is_student,
         auth_provider, is_email_verified, student_completed, is_active
       )
       VALUES ($1, $2, $3, 'co_developer', FALSE, 'email', TRUE, TRUE, TRUE)
       RETURNING id, full_name, email, role, is_active, last_login_at, created_at`,
      [email, passwordHash, fullName]
    );

    sendSuccess(res, {
      statusCode: 201,
      message: `Co-Developer account created for ${fullName}.`,
      data: {
        coDeveloper: serializeStaffAccount(rows[0]),
      },
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }
    throw err;
  }
});

export const deleteCoDeveloper = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `DELETE FROM users
     WHERE id = $1 AND role = 'co_developer'
     RETURNING id, full_name, email`,
    [req.params.coDeveloperId]
  );

  if (!rows[0]) {
    throw new AppError('Co-Developer account not found.', 404, 'CO_DEVELOPER_NOT_FOUND');
  }

  sendSuccess(res, {
    message: `Removed Co-Developer ${rows[0].full_name}.`,
    data: { deletedId: rows[0].id },
  });
});

/* ==================== CO-DEVELOPER: STORE MANAGER MANAGEMENT ==================== */

export const listStoreManagers = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT
       u.id,
       u.full_name,
       u.email,
       u.role,
       u.is_active,
       u.last_login_at,
       u.created_at,
       COALESCE(p_agg.product_count, 0)::int AS product_count
     FROM users u
     LEFT JOIN (
       SELECT created_by, COUNT(*)::int AS product_count
       FROM products
       WHERE created_by IS NOT NULL
       GROUP BY created_by
     ) p_agg ON p_agg.created_by = u.id
     WHERE u.role = 'manager'
     ORDER BY u.created_at DESC`
  );

  sendSuccess(res, {
    message: 'Managers loaded',
    data: {
      managers: rows.map((row) =>
        serializeStaffAccount(row, {
          productCount: Number(row.product_count || 0),
        })
      ),
    },
  });
});

export const createStoreManager = asyncHandler(async (req, res) => {
  const fullName = req.body.fullName.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;

  const emailCheck = await query(
    `SELECT id FROM users WHERE email = $1 LIMIT 1`,
    [email]
  );
  if (emailCheck.rows[0]) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    const { rows } = await query(
      `INSERT INTO users (
         email, password_hash, full_name, role, is_student,
         auth_provider, is_email_verified, student_completed, is_active
       )
       VALUES ($1, $2, $3, 'manager', FALSE, 'email', TRUE, TRUE, TRUE)
       RETURNING id, full_name, email, role, is_active, last_login_at, created_at`,
      [email, passwordHash, fullName]
    );

    sendSuccess(res, {
      statusCode: 201,
      message: `Manager account created for ${fullName}.`,
      data: {
        manager: serializeStaffAccount(rows[0], { productCount: 0 }),
      },
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }
    throw err;
  }
});

export const deleteStoreManager = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `DELETE FROM users
     WHERE id = $1 AND role = 'manager'
     RETURNING id, full_name, email`,
    [req.params.managerId]
  );

  if (!rows[0]) {
    throw new AppError('Manager account not found.', 404, 'MANAGER_NOT_FOUND');
  }

  sendSuccess(res, {
    message: `Removed Manager ${rows[0].full_name}.`,
    data: { deletedId: rows[0].id },
  });
});

/* ==================== CO-DEVELOPER: USER GOVT ID VERIFICATION PORTAL ==================== */

export const listUserFreelancerApplications = asyncHandler(async (req, res) => {
  const statusFilter = req.query.status || 'all';

  const [countsRes, listRes] = await Promise.all([
    query(
      `SELECT
         COUNT(*)::int AS total,
         COALESCE(SUM(CASE WHEN fp.verification_status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending,
         COALESCE(SUM(CASE WHEN fp.verification_status = 'verified' THEN 1 ELSE 0 END), 0)::int AS verified,
         COALESCE(SUM(CASE WHEN fp.verification_status = 'rejected' THEN 1 ELSE 0 END), 0)::int AS rejected
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.is_active = TRUE
         AND u.is_active = TRUE
         AND u.is_student = FALSE`
    ),
    statusFilter === 'all'
      ? query(
          `SELECT ${USER_APP_SELECT}
           FROM freelancer_profiles fp
           INNER JOIN users u ON u.id = fp.user_id
           WHERE fp.is_active = TRUE
             AND u.is_active = TRUE
             AND u.is_student = FALSE
           ORDER BY
             CASE fp.verification_status
               WHEN 'pending' THEN 0
               WHEN 'rejected' THEN 1
               ELSE 2
             END,
             fp.updated_at DESC`
        )
      : query(
          `SELECT ${USER_APP_SELECT}
           FROM freelancer_profiles fp
           INNER JOIN users u ON u.id = fp.user_id
           WHERE fp.is_active = TRUE
             AND u.is_active = TRUE
             AND u.is_student = FALSE
             AND fp.verification_status = $1
           ORDER BY fp.updated_at DESC`,
          [statusFilter]
        ),
  ]);

  const counts = countsRes.rows[0] || { total: 0, pending: 0, verified: 0, rejected: 0 };

  sendSuccess(res, {
    message: 'User freelancer applications loaded',
    data: {
      counts: {
        total: Number(counts.total || 0),
        pending: Number(counts.pending || 0),
        verified: Number(counts.verified || 0),
        rejected: Number(counts.rejected || 0),
      },
      applications: listRes.rows.map((row) => serializeUserApplication(row)),
    },
  });
});

export const getUserFreelancerApplicationById = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT ${USER_APP_SELECT}
     FROM freelancer_profiles fp
     INNER JOIN users u ON u.id = fp.user_id
     WHERE fp.id = $1
       AND fp.is_active = TRUE
       AND u.is_active = TRUE
       AND u.is_student = FALSE
     LIMIT 1`,
    [req.params.freelancerId]
  );

  const row = rows[0];
  if (!row) {
    throw new AppError(
      'User freelancer application not found.',
      404,
      'APPLICATION_NOT_FOUND'
    );
  }

  const govtIdPreviewUrl = row.student_id_storage_path
    ? await createSignedStudentIdViewUrl({
        storagePath: row.student_id_storage_path,
        expiresIn: 900,
      })
    : '';

  sendSuccess(res, {
    message: 'Application details loaded',
    data: {
      application: serializeUserApplication(row, { govtIdPreviewUrl }),
    },
  });
});

export const reviewUserFreelancerApplication = asyncHandler(async (req, res) => {
  const { action, note } = req.body;
  const nextStatus = action === 'verify' ? 'verified' : 'rejected';
  const nextNote = action === 'reject' ? note.trim() || null : null;

  const { rows } = await query(
    `UPDATE freelancer_profiles fp
     SET verification_status = $2,
         verified_by = $3,
         verified_at = NOW(),
         verification_note = $4
     FROM users u
     WHERE fp.id = $1
       AND fp.user_id = u.id
       AND fp.is_active = TRUE
       AND u.is_active = TRUE
       AND u.is_student = FALSE
     RETURNING ${USER_APP_SELECT}`,
    [req.params.freelancerId, nextStatus, req.user.id, nextNote]
  );

  if (!rows[0]) {
    throw new AppError(
      'User freelancer application not found.',
      404,
      'APPLICATION_NOT_FOUND'
    );
  }

  await cacheInvalidatePrefix('freelancers:');

  const updated = rows[0];
  const govtIdPreviewUrl = updated.student_id_storage_path
    ? await createSignedStudentIdViewUrl({
        storagePath: updated.student_id_storage_path,
        expiresIn: 900,
      })
    : '';

  sendSuccess(res, {
    message:
      nextStatus === 'verified'
        ? `${updated.full_name} has been verified!`
        : `${updated.full_name}'s verification has been rejected.`,
    data: {
      application: serializeUserApplication(updated, { govtIdPreviewUrl }),
    },
  });
});
