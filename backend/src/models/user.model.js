import { query, withTransaction } from '../config/db.js';

const PUBLIC_USER_COLUMNS = `
  id, email, full_name, role, stream, college, branch, year_of_study,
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
      `SELECT id, email, full_name, role, is_active, token_version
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

  async updateProfile(
    userId,
    { fullName, stream, college, branch, yearOfStudy, studentCompleted }
  ) {
    const { rows } = await query(
      `UPDATE users
       SET full_name = COALESCE($2, full_name),
           stream = COALESCE($3, stream),
           college = COALESCE($4, college),
           branch = COALESCE($5, branch),
           year_of_study = COALESCE($6, year_of_study),
           student_completed = COALESCE($7, student_completed)
       WHERE id = $1
       RETURNING ${PUBLIC_USER_COLUMNS}`,
      [
        userId,
        fullName !== undefined ? fullName.trim() : null,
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
    const { rows } = await query(
      `DELETE FROM users
       WHERE id = $1
       RETURNING id, email, role`,
      [userId]
    );
    return rows[0] || null;
  },
};

export default UserModel;
