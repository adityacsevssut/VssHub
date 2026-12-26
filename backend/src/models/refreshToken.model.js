import { query } from '../config/db.js';

const RefreshTokenModel = {
  async create(
    { userId, tokenHash, familyId, userAgent = null, ipAddress = null, expiresAt },
    client = null
  ) {
    const runner = client || { query };
    const { rows } = await runner.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, user_agent, ip_address, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, family_id, expires_at, created_at`,
      [userId, tokenHash, familyId, userAgent, ipAddress, expiresAt]
    );
    return rows[0];
  },

  async findByHashForUpdate(tokenHash, client) {
    const { rows } = await client.query(
      `SELECT id, user_id, token_hash, family_id, expires_at, revoked_at, replaced_by
       FROM refresh_tokens
       WHERE token_hash = $1
       LIMIT 1
       FOR UPDATE`,
      [tokenHash]
    );
    return rows[0] || null;
  },

  async markReplaced({ id, replacedBy }, client) {
    await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW(), replaced_by = $2
       WHERE id = $1`,
      [id, replacedBy]
    );
  },

  async revokeFamily(familyId, client = null) {
    const runner = client || { query };
    await runner.query(
      `UPDATE refresh_tokens
       SET revoked_at = COALESCE(revoked_at, NOW())
       WHERE family_id = $1 AND revoked_at IS NULL`,
      [familyId]
    );
  },

  async revokeByHash(tokenHash) {
    await query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE token_hash = $1 AND revoked_at IS NULL`,
      [tokenHash]
    );
  },

  async revokeAllForUser(userId, client = null) {
    const runner = client || { query };
    await runner.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW()
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId]
    );
  },
};

export default RefreshTokenModel;
