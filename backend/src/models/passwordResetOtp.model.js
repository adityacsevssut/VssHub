import { query } from '../config/db.js';

const PasswordResetOtpModel = {
  async findLatestOpenByEmail(email, client = null) {
    const runner = client || { query };
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await runner.query(
      `SELECT id, user_id, email, otp_hash, reset_token_hash, reset_token_expires_at,
              attempts, max_attempts, expires_at, resend_available_at, consumed_at, created_at
       FROM password_reset_otps
       WHERE email = $1 AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [normalizedEmail]
    );
    return rows[0] || null;
  },

  async findLatestResendWindow(email, client = null) {
    const runner = client || { query };
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await runner.query(
      `SELECT id, resend_available_at
       FROM password_reset_otps
       WHERE email = $1 AND consumed_at IS NULL AND resend_available_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [normalizedEmail]
    );
    return rows[0] || null;
  },

  async invalidateOpenForUser(userId, client = null) {
    const runner = client || { query };
    await runner.query(
      `UPDATE password_reset_otps
       SET consumed_at = NOW()
       WHERE user_id = $1 AND consumed_at IS NULL`,
      [userId]
    );
  },

  async create(
    { userId, email, otpHash, expiresAt, resendAvailableAt, requestedIp = null },
    client = null
  ) {
    const runner = client || { query };
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await runner.query(
      `INSERT INTO password_reset_otps (
         user_id, email, otp_hash, expires_at, resend_available_at, requested_ip
       )
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, expires_at, resend_available_at`,
      [userId, normalizedEmail, otpHash, expiresAt, resendAvailableAt, requestedIp]
    );
    return rows[0];
  },

  async incrementAttempts(id, client = null) {
    const runner = client || { query };
    const { rows } = await runner.query(
      `UPDATE password_reset_otps
       SET attempts = attempts + 1
       WHERE id = $1
       RETURNING attempts, max_attempts`,
      [id]
    );
    return rows[0] || null;
  },

  async markVerifiedWithResetToken({ id, resetTokenHash, resetTokenExpiresAt }, client) {
    await client.query(
      `UPDATE password_reset_otps
       SET reset_token_hash = $2,
           reset_token_expires_at = $3
       WHERE id = $1`,
      [id, resetTokenHash, resetTokenExpiresAt]
    );
  },

  async findValidByResetTokenHash(email, resetTokenHash, client) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const { rows } = await client.query(
      `SELECT id, user_id, email, reset_token_expires_at, consumed_at
       FROM password_reset_otps
       WHERE email = $1
         AND reset_token_hash = $2
         AND consumed_at IS NULL
         AND reset_token_expires_at > NOW()
       LIMIT 1
       FOR UPDATE`,
      [normalizedEmail, resetTokenHash]
    );
    return rows[0] || null;
  },

  async markConsumed(id, client = null) {
    const runner = client || { query };
    await runner.query(
      `UPDATE password_reset_otps
       SET consumed_at = NOW()
       WHERE id = $1`,
      [id]
    );
  },
};

export default PasswordResetOtpModel;
