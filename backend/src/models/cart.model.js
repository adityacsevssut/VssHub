import { query } from '../config/db.js';

function formatCartRow(row) {
  return {
    id: row.product_id,
    title: row.title,
    categoryId: row.category_id || '',
    format: row.format || 'Digital File',
    price: Number(row.price ?? 0),
    originalPrice:
      row.original_price !== null && row.original_price !== undefined
        ? Number(row.original_price)
        : undefined,
    image: row.image_url || '',
    demoUrl: row.demo_url || '',
    qty: 1,
    addedAt: row.created_at,
  };
}

const CartModel = {
  async listByUser(userId) {
    const { rows } = await query(
      `SELECT
         product_id, title, category_id, format,
         price, original_price, image_url, demo_url, created_at
       FROM user_carts
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows.map(formatCartRow);
  },

  async upsertItem(userId, productId, item) {
    await query(
      `INSERT INTO user_carts (
         user_id, product_id, title, category_id, format,
         price, original_price, image_url, demo_url
       )
       VALUES ($1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), $6, $7, NULLIF($8, ''), NULLIF($9, ''))
       ON CONFLICT (user_id, product_id) DO UPDATE SET
         title = EXCLUDED.title,
         category_id = EXCLUDED.category_id,
         format = EXCLUDED.format,
         price = EXCLUDED.price,
         original_price = EXCLUDED.original_price,
         image_url = EXCLUDED.image_url,
         demo_url = EXCLUDED.demo_url`,
      [
        userId,
        productId,
        item.title,
        item.categoryId || '',
        item.format || 'Digital File',
        Number(item.price ?? 0),
        item.originalPrice !== undefined && item.originalPrice !== null
          ? Number(item.originalPrice)
          : null,
        item.image || '',
        item.demoUrl || '',
      ]
    );
    return this.listByUser(userId);
  },

  async removeItem(userId, productId) {
    await query(
      `DELETE FROM user_carts
       WHERE user_id = $1 AND product_id = $2`,
      [userId, productId]
    );
    return this.listByUser(userId);
  },

  async clearByUser(userId) {
    await query(`DELETE FROM user_carts WHERE user_id = $1`, [userId]);
    return [];
  },
};

export default CartModel;
