import { query } from '../config/db.js';
import { serializeFreelancer } from '../models/freelancer.model.js';
import { createSignedStudentIdViewUrl } from '../services/storage.service.js';
import { cacheInvalidatePrefix } from '../services/cache.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { hashPassword } from '../utils/password.js';

const AMBASSADOR_APP_SELECT = `
  fp.id,
  fp.user_id,
  u.email,
  u.full_name,
  u.college,
  u.branch,
  u.year_of_study,
  u.stream,
  (u.student_id_storage_path IS NOT NULL) AS has_student_id,
  u.student_id_storage_path,
  u.student_id_uploaded_at,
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

function serializeAmbassadorRow(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    name: row.full_name,
    email: row.email,
    college: row.ambassador_college || '',
    isActive: Boolean(row.is_active),
    pendingCount: Number(row.pending_count ?? 0),
    verifiedCount: Number(row.verified_count ?? 0),
    rejectedCount: Number(row.rejected_count ?? 0),
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at || null,
  };
}

function serializeApplicationRow(row, { studentIdPreviewUrl = '' } = {}) {
  const base = serializeFreelancer(row);
  return {
    ...base,
    email: row.email || '',
    hasStudentId: Boolean(row.has_student_id),
    studentIdUploadedAt: row.student_id_uploaded_at || null,
    studentIdPreviewUrl,
  };
}

function assertAmbassadorCollege(req) {
  const college = String(req.user?.ambassadorCollege || '').trim();
  if (!college) {
    throw new AppError(
      'Your ambassador account is not assigned to a college. Contact the developer.',
      403,
      'AMBASSADOR_COLLEGE_MISSING'
    );
  }
  return college;
}

/* ==================== DEVELOPER-ONLY AMBASSADOR MANAGEMENT ==================== */

export const listAmbassadors = asyncHandler(async (_req, res) => {
  const { rows } = await query(
    `SELECT
       a.id, a.full_name, a.email, a.ambassador_college, a.is_active,
       a.last_login_at, a.created_at,
       COALESCE(SUM(CASE WHEN fp.verification_status = 'pending' THEN 1 ELSE 0 END), 0)::int AS pending_count,
       COALESCE(SUM(CASE WHEN fp.verification_status = 'verified' THEN 1 ELSE 0 END), 0)::int AS verified_count,
       COALESCE(SUM(CASE WHEN fp.verification_status = 'rejected' THEN 1 ELSE 0 END), 0)::int AS rejected_count
     FROM users a
     LEFT JOIN users s
       ON s.is_active = TRUE
       AND COALESCE(s.is_student, TRUE) = TRUE
       AND s.college IS NOT NULL
       AND lower(btrim(s.college)) = lower(btrim(a.ambassador_college))
     LEFT JOIN freelancer_profiles fp
       ON fp.user_id = s.id AND fp.is_active = TRUE
     WHERE a.role = 'ambassador'
     GROUP BY a.id
     ORDER BY a.created_at DESC`
  );

  sendSuccess(res, {
    message: 'Student ambassadors loaded',
    data: {
      ambassadors: rows.map(serializeAmbassadorRow),
    },
  });
});

export const createAmbassador = asyncHandler(async (req, res) => {
  const fullName = req.body.fullName.trim();
  const email = req.body.email.trim().toLowerCase();
  const password = req.body.password;
  const college = req.body.college.trim();

  // Strict rule: one Student Ambassador per college
  const collegeCheck = await query(
    `SELECT id, full_name, ambassador_college
     FROM users
     WHERE role = 'ambassador'
       AND ambassador_college IS NOT NULL
       AND lower(btrim(ambassador_college)) = lower(btrim($1))
     LIMIT 1`,
    [college]
  );

  if (collegeCheck.rows[0]) {
    const existing = collegeCheck.rows[0];
    throw new AppError(
      `In ${existing.ambassador_college}, ${existing.full_name} already exists as Student Ambassador. We cannot create another one for this college—delete them first to proceed.`,
      409,
      'AMBASSADOR_COLLEGE_EXISTS'
    );
  }

  // Prevent email collision with any existing user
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
         email, password_hash, full_name, role, ambassador_college,
         college, auth_provider, is_email_verified, student_completed, is_active
       )
       VALUES ($1, $2, $3, 'ambassador', $4, $4, 'email', TRUE, TRUE, TRUE)
       RETURNING id, full_name, email, ambassador_college, is_active, last_login_at, created_at`,
      [email, passwordHash, fullName, college]
    );

    sendSuccess(res, {
      statusCode: 201,
      message: `Student Ambassador account created for ${college}.`,
      data: {
        ambassador: serializeAmbassadorRow({
          ...rows[0],
          pending_count: 0,
          verified_count: 0,
          rejected_count: 0,
        }),
      },
    });
  } catch (err) {
    if (err?.code === '23505') {
      const constraint = String(err?.constraint || '');
      if (constraint.includes('ambassador_per_college')) {
        throw new AppError(
          `A Student Ambassador already exists for ${college}. Delete them first to proceed.`,
          409,
          'AMBASSADOR_COLLEGE_EXISTS'
        );
      }
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }
    throw err;
  }
});

export const deleteAmbassador = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `DELETE FROM users
     WHERE id = $1 AND role = 'ambassador'
     RETURNING id, full_name, ambassador_college`,
    [req.params.ambassadorId]
  );

  if (!rows[0]) {
    throw new AppError('Student Ambassador account not found.', 404, 'AMBASSADOR_NOT_FOUND');
  }

  sendSuccess(res, {
    message: `Removed ambassador ${rows[0].full_name} (${rows[0].ambassador_college}).`,
    data: { deletedId: rows[0].id },
  });
});

/* ==================== AMBASSADOR-ONLY VERIFICATION PORTAL ==================== */

export const listCollegeApplications = asyncHandler(async (req, res) => {
  const college = assertAmbassadorCollege(req);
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
         AND COALESCE(u.is_student, TRUE) = TRUE
         AND u.college IS NOT NULL
         AND lower(btrim(u.college)) = lower(btrim($1))`,
      [college]
    ),
    statusFilter === 'all'
      ? query(
          `SELECT ${AMBASSADOR_APP_SELECT}
           FROM freelancer_profiles fp
           INNER JOIN users u ON u.id = fp.user_id
           WHERE fp.is_active = TRUE
             AND u.is_active = TRUE
             AND COALESCE(u.is_student, TRUE) = TRUE
             AND u.college IS NOT NULL
             AND lower(btrim(u.college)) = lower(btrim($1))
           ORDER BY
             CASE fp.verification_status
               WHEN 'pending' THEN 0
               WHEN 'rejected' THEN 1
               ELSE 2
             END,
             fp.updated_at DESC`,
          [college]
        )
      : query(
          `SELECT ${AMBASSADOR_APP_SELECT}
           FROM freelancer_profiles fp
           INNER JOIN users u ON u.id = fp.user_id
           WHERE fp.is_active = TRUE
             AND u.is_active = TRUE
             AND COALESCE(u.is_student, TRUE) = TRUE
             AND u.college IS NOT NULL
             AND lower(btrim(u.college)) = lower(btrim($1))
             AND fp.verification_status = $2
           ORDER BY fp.updated_at DESC`,
          [college, statusFilter]
        ),
  ]);

  const counts = countsRes.rows[0] || { total: 0, pending: 0, verified: 0, rejected: 0 };

  sendSuccess(res, {
    message: 'Applications loaded',
    data: {
      college,
      counts: {
        total: Number(counts.total || 0),
        pending: Number(counts.pending || 0),
        verified: Number(counts.verified || 0),
        rejected: Number(counts.rejected || 0),
      },
      applications: listRes.rows.map((row) => serializeApplicationRow(row)),
    },
  });
});

export const getCollegeApplicationById = asyncHandler(async (req, res) => {
  const college = assertAmbassadorCollege(req);
  const { rows } = await query(
    `SELECT ${AMBASSADOR_APP_SELECT}
     FROM freelancer_profiles fp
     INNER JOIN users u ON u.id = fp.user_id
     WHERE fp.id = $1
       AND fp.is_active = TRUE
       AND u.is_active = TRUE
       AND COALESCE(u.is_student, TRUE) = TRUE
       AND u.college IS NOT NULL
       AND lower(btrim(u.college)) = lower(btrim($2))
     LIMIT 1`,
    [req.params.freelancerId, college]
  );

  const row = rows[0];
  if (!row) {
    throw new AppError(
      'Freelancer application not found for your college.',
      404,
      'APPLICATION_NOT_FOUND'
    );
  }

  const studentIdPreviewUrl = row.student_id_storage_path
    ? await createSignedStudentIdViewUrl({
        storagePath: row.student_id_storage_path,
        expiresIn: 900,
      })
    : '';

  sendSuccess(res, {
    message: 'Application details loaded',
    data: {
      application: serializeApplicationRow(row, { studentIdPreviewUrl }),
    },
  });
});

export const reviewCollegeApplication = asyncHandler(async (req, res) => {
  const college = assertAmbassadorCollege(req);
  const { action, note } = req.body;
  const nextStatus = action === 'verify' ? 'verified' : 'rejected';
  const nextNote = action === 'reject' ? note.trim() || null : null;

  // Single atomic UPDATE ... FROM users ... RETURNING collapses 3 DB round-trips into 1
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
       AND COALESCE(u.is_student, TRUE) = TRUE
       AND u.college IS NOT NULL
       AND lower(btrim(u.college)) = lower(btrim($5))
     RETURNING ${AMBASSADOR_APP_SELECT}`,
    [req.params.freelancerId, nextStatus, req.user.id, nextNote, college]
  );

  if (!rows[0]) {
    // Only run secondary lookup on miss to return exact 404 vs 403 COLLEGE_MISMATCH
    const existsRes = await query(
      `SELECT fp.id
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1 AND fp.is_active = TRUE AND u.is_active = TRUE
       LIMIT 1`,
      [req.params.freelancerId]
    );
    if (!existsRes.rows[0]) {
      throw new AppError('Freelancer application not found.', 404, 'APPLICATION_NOT_FOUND');
    }
    throw new AppError(
      'You can only verify freelancers belonging to your assigned college.',
      403,
      'COLLEGE_MISMATCH'
    );
  }

  await cacheInvalidatePrefix('freelancers:');

  const updated = rows[0];
  const studentIdPreviewUrl = updated.student_id_storage_path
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
      application: serializeApplicationRow(updated, { studentIdPreviewUrl }),
    },
  });
});
