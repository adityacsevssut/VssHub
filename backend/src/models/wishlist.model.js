import { query } from '../config/db.js';

const WishlistModel = {
  async listByUser(userId) {
    const { rows } = await query(
      `SELECT product_id, item_snapshot, created_at
       FROM user_wishlists
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    const productIds = rows.map((row) => row.product_id);
    const items = rows.map((row) => {
      const snap =
        row.item_snapshot && typeof row.item_snapshot === 'object'
          ? row.item_snapshot
          : {};
      return {
        ...snap,
        id: row.product_id,
        savedAt: row.created_at,
      };
    });
    return { productIds, items };
  },

  async listProductIdsByUser(userId) {
    const { productIds } = await this.listByUser(userId);
    return productIds;
  },

  async addItem(userId, productId, snapshot = null) {
    const cleanSnapshot =
      snapshot && typeof snapshot === 'object' && Object.keys(snapshot).length > 0
        ? JSON.stringify({
            id: productId,
            title: snapshot.title || '',
            categoryId: snapshot.categoryId || '',
            format: snapshot.format || '',
            price: Number(snapshot.price ?? 0),
            originalPrice:
              snapshot.originalPrice !== undefined && snapshot.originalPrice !== null
                ? Number(snapshot.originalPrice)
                : undefined,
            image: snapshot.image || '',
            demoUrl: snapshot.demoUrl || '',
          })
        : null;

    await query(
      `INSERT INTO user_wishlists (user_id, product_id, item_snapshot)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (user_id, product_id) DO UPDATE SET
         item_snapshot = COALESCE(EXCLUDED.item_snapshot, user_wishlists.item_snapshot)`,
      [userId, productId, cleanSnapshot]
    );
    return this.listByUser(userId);
  },

  async removeItem(userId, productId) {
    await query(
      `DELETE FROM user_wishlists
       WHERE user_id = $1 AND product_id = $2`,
      [userId, productId]
    );
    return this.listByUser(userId);
  },
};

export default WishlistModel;
