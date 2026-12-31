import { query, withTransaction } from '../config/db.js';

const PUBLIC_USER_COLUMNS = `
  id, email, full_name, role, is_student, ambassador_college,
  (student_id_storage_path IS NOT NULL) AS has_student_id,
  stream, college, branch, year_of_study,
  auth_provider, avatar_url, student_completed,
  (password_hash IS NOT NULL) AS has_password,
  is_email_verified, is_active, last_login_at, created_at, updated_at
`;

const UserModel = {
  async findByEmail(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await query(
      `SELECT ${PUBLIC_USER_COLUMNS}, password_hash, token_version, failed_login_attempts, locked_until
       FROM users
       WHERE email = $1
       LIMIT 1`,
      [normalizedEmail]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const { rows } = await query(
      `SELECT ${PUBLIC_USER_COLUMNS}
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async findAuthStateById(id) {
    const { rows } = await query(
      `SELECT id, email, full_name, role, ambassador_college, is_active, token_version
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async upsertGoogleUser({ supabaseUserId, email, fullName, avatarUrl = null }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const cleanName =
      String(fullName || '').trim().length >= 2
        ? String(fullName).trim()
        : normalizedEmail.split('@')[0].slice(0, 60) || 'FYVORA Student';

    return withTransaction(async (client) => {
      // 1) Look up by Supabase UID first (authoritative Google identity)
      const byUid = await client.query(
        `SELECT id, email, is_active
         FROM users
         WHERE supabase_user_id = $1
         LIMIT 1
         FOR UPDATE`,
        [supabaseUserId]
      );

      if (byUid.rows[0]) {
        const updated = await client.query(
          `UPDATE users
           SET is_email_verified = TRUE,
               avatar_url = COALESCE(NULLIF(avatar_url, ''), $2),
               last_login_at = NOW(),
               failed_login_attempts = 0,
               locked_until = NULL
           WHERE id = $1
           RETURNING ${PUBLIC_USER_COLUMNS}, token_version`,
          [byUid.rows[0].id, avatarUrl]
        );
        return updated.rows[0];
      }

      // 2) Link an existing account with the same verified email
      const byEmail = await client.query(
        `SELECT id, supabase_user_id, is_active
         FROM users
         WHERE email = $1
         LIMIT 1
         FOR UPDATE`,
        [normalizedEmail]
      );

      if (byEmail.rows[0]) {
        const linked = await client.query(
          `UPDATE users
           SET supabase_user_id = COALESCE(supabase_user_id, $2),
               is_email_verified = TRUE,
               avatar_url = COALESCE(NULLIF(avatar_url, ''), $3),
               last_login_at = NOW(),
               failed_login_attempts = 0,
               locked_until = NULL
           WHERE id = $1
           RETURNING ${PUBLIC_USER_COLUMNS}, token_version`,
          [byEmail.rows[0].id, supabaseUserId, avatarUrl]
        );
        return linked.rows[0];
      }

      // 3) First-time Google sign-in creates the student account automatically (no separate sign up)
      const inserted = await client.query(
        `INSERT INTO users (
           email, password_hash, full_name, role, auth_provider,
           supabase_user_id, avatar_url, is_email_verified, last_login_at
         )
         VALUES ($1, NULL, $2, 'student', 'google', $3, $4, TRUE, NOW())
         RETURNING ${PUBLIC_USER_COLUMNS}, token_version`,
        [normalizedEmail, cleanName, supabaseUserId, avatarUrl]
      );
      return inserted.rows[0];
    });
  },

  async recordLoginSuccess(userId) {
    const { rows } = await query(
      `UPDATE users
       SET failed_login_attempts = 0,
           locked_until = NULL,
           last_login_at = NOW()
       WHERE id = $1
       RETURNING ${PUBLIC_USER_COLUMNS}, token_version`,
      [userId]
    );
    return rows[0] || null;
  },

  async recordLoginFailure(userId, { lockAfterAttempts = 5, lockMinutes = 15 } = {}) {
    await query(
      `UPDATE users
       SET failed_login_attempts = failed_login_attempts + 1,
           locked_until = CASE
             WHEN failed_login_attempts + 1 >= $2
               THEN NOW() + ($3 * INTERVAL '1 minute')
             ELSE locked_until
           END
       WHERE id = $1`,
      [userId, lockAfterAttempts, lockMinutes]
    );
  },

  async setInitialPassword(userId, passwordHash) {
    const { rows } = await query(
      `UPDATE users
       SET password_hash = $2,
           failed_login_attempts = 0,
           locked_until = NULL
       WHERE id = $1 AND password_hash IS NULL
       RETURNING ${PUBLIC_USER_COLUMNS}`,
      [userId, passwordHash]
    );
    return rows[0] || null;
  },

  async updatePasswordAndRevokeSessions(client, userId, passwordHash) {
    const runner = client || { query };
    const { rows } = await runner.query(
      `UPDATE users
       SET password_hash = $2,
           token_version = token_version + 1,
           failed_login_attempts = 0,
           locked_until = NULL
       WHERE id = $1
       RETURNING ${PUBLIC_USER_COLUMNS}, token_version`,
      [userId, passwordHash]
    );
    return rows[0] || null;
  },

  async incrementTokenVersion(userId, client = null) {
    const runner = client || { query };
    await runner.query(
      `UPDATE users SET token_version = token_version + 1 WHERE id = $1`,
      [userId]
    );
  },

  async findStudentIdPathById(userId) {
    const { rows } = await query(
      `SELECT id, role, is_student, student_completed, student_id_storage_path, student_id_uploaded_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [userId]
    );
    return rows[0] || null;
  },

  async updateStudentIdPath(userId, storagePath) {
    const { rows } = await query(
      `UPDATE users
       SET student_id_storage_path = $2::text,
           student_id_uploaded_at = CASE WHEN $2::text IS NULL THEN NULL ELSE NOW() END
       WHERE id = $1
       RETURNING id, (student_id_storage_path IS NOT NULL) AS has_student_id, student_id_uploaded_at`,
      [userId, storagePath || null]
    );
    return rows[0] || null;
  },

  async updateProfile(
    userId,
    { fullName, isStudent, stream, college, branch, yearOfStudy, studentCompleted }
  ) {
    if (isStudent === false) {
      const { rows } = await query(
        `UPDATE users
         SET full_name = COALESCE($2, full_name),
             is_student = FALSE,
             stream = NULL,
             college = NULL,
             branch = NULL,
             year_of_study = NULL,
             student_completed = COALESCE($3, TRUE)
         WHERE id = $1
         RETURNING ${PUBLIC_USER_COLUMNS}`,
        [
          userId,
          fullName !== undefined ? fullName.trim() : null,
          studentCompleted !== undefined ? Boolean(studentCompleted) : true,
        ]
      );
      return rows[0] || null;
    }

    const { rows } = await query(
      `UPDATE users
       SET full_name = COALESCE($2, full_name),
           is_student = COALESCE($3, is_student),
           stream = COALESCE($4, stream),
           college = COALESCE($5, college),
           branch = COALESCE($6, branch),
           year_of_study = COALESCE($7, year_of_study),
           student_completed = COALESCE($8, student_completed)
       WHERE id = $1
       RETURNING ${PUBLIC_USER_COLUMNS}`,
      [
        userId,
        fullName !== undefined ? fullName.trim() : null,
        isStudent !== undefined ? Boolean(isStudent) : null,
        stream !== undefined ? stream.trim() : null,
        college !== undefined ? college.trim() : null,
        branch !== undefined ? branch.trim() : null,
        yearOfStudy !== undefined ? yearOfStudy.trim() : null,
        studentCompleted !== undefined ? Boolean(studentCompleted) : null,
      ]
    );
    return rows[0] || null;
  },
  async deleteById(userId) {
    return withTransaction(async (client) => {
      const targetRes = await client.query(
        `SELECT id, email, role, supabase_user_id, student_id_storage_path
         FROM users
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [userId]
      );
      const target = targetRes.rows[0];
      if (!target) return null;

      const normalizedEmail = String(target.email || '').trim().toLowerCase();

      const fpRes = await client.query(
        `SELECT id, avatar_storage_path, thumbnail_storage_path
         FROM freelancer_profiles
         WHERE user_id = $1`,
        [userId]
      );
      const freelancerProfile = fpRes.rows[0] || null;
      const freelancerId = freelancerProfile?.id || null;

      // Explicitly wipe every user & freelancer record in one atomic transaction
      const otpDel = await client.query(
        `DELETE FROM password_reset_otps
         WHERE user_id = $1 OR lower(email) = $2`,
        [userId, normalizedEmail]
      );
      const rtDel = await client.query(
        `DELETE FROM refresh_tokens WHERE user_id = $1`,
        [userId]
      );
      const wishDel = await client.query(
        `DELETE FROM user_wishlists WHERE user_id = $1`,
        [userId]
      );
      const cartDel = await client.query(
        `DELETE FROM user_carts WHERE user_id = $1`,
        [userId]
      );
      const userProdDel = await client.query(
        `DELETE FROM user_products WHERE user_id = $1`,
        [userId]
      );
      const prodRateDel = await client.query(
        `DELETE FROM product_ratings WHERE user_id = $1`,
        [userId]
      );
      const fbDel = await client.query(
        `DELETE FROM student_feedbacks WHERE user_id = $1`,
        [userId]
      );
      const frRateDel = freelancerId
        ? await client.query(
            `DELETE FROM freelancer_ratings
             WHERE reviewer_user_id = $1 OR freelancer_id = $2`,
            [userId, freelancerId]
          )
        : await client.query(
            `DELETE FROM freelancer_ratings WHERE reviewer_user_id = $1`,
            [userId]
          );
      const fpDel = await client.query(
        `DELETE FROM freelancer_profiles WHERE user_id = $1`,
        [userId]
      );
      await client.query(`DELETE FROM users WHERE id = $1`, [userId]);

      return {
        user: target,
        storagePaths: [
          freelancerProfile?.avatar_storage_path,
          freelancerProfile?.thumbnail_storage_path,
        ].filter(Boolean),
        studentIdStoragePath: target.student_id_storage_path || null,
        deletedCounts: {
          passwordResetOtps: otpDel.rowCount || 0,
          refreshTokens: rtDel.rowCount || 0,
          wishlists: wishDel.rowCount || 0,
          carts: cartDel.rowCount || 0,
          userProducts: userProdDel.rowCount || 0,
          productRatings: prodRateDel.rowCount || 0,
          studentFeedbacks: fbDel.rowCount || 0,
          freelancerRatings: frRateDel.rowCount || 0,
          freelancerProfiles: fpDel.rowCount || 0,
          users: 1,
        },
      };
    });
  },
};

export default UserModel;
