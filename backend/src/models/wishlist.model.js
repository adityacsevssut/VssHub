import { query } from '../config/db.js';

const WishlistModel = {
  async listProductIdsByUser(userId) {
    const { rows } = await query(
      `SELECT product_id
       FROM user_wishlists
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows.map((row) => row.product_id);
  },

  async addItem(userId, productId) {
    await query(
      `INSERT INTO user_wishlists (user_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [userId, productId]
    );
    return this.listProductIdsByUser(userId);
  },

  async removeItem(userId, productId) {
    await query(
      `DELETE FROM user_wishlists
       WHERE user_id = $1 AND product_id = $2`,
      [userId, productId]
    );
    return this.listProductIdsByUser(userId);
  },
};

export default WishlistModel;
