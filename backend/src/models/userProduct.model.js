import crypto from 'node:crypto';
import { query } from '../config/db.js';

function serializeLibraryRow(row) {
  return {
    id: row.product_id,
    categoryId: row.category_id,
    subDomain: row.sub_domain,
    title: row.title,
    description: row.description,
    format: row.format,
    price: Number(row.price ?? 0),
    image: row.image_url,
    demoUrl: row.category_id === 'personal-portfolio' ? row.demo_url || '' : '',
    orderId: row.order_id,
    accessType: row.access_type,
    amountPaid: Number(row.amount_paid ?? 0),
    purchasedAt: row.claimed_at,
    hasZip: Boolean(row.zip_storage_path),
    zipFileName: row.zip_file_name || '',
    zipSizeBytes:
      row.zip_size_bytes !== null && row.zip_size_bytes !== undefined
        ? Number(row.zip_size_bytes)
        : null,
  };
}

const UserProductModel = {
  async listByUser(userId) {
    const { rows } = await query(
      `SELECT
         up.product_id,
         up.order_id,
         up.access_type,
         up.amount_paid,
         up.claimed_at,
         p.category_id,
         p.sub_domain,
         p.title,
         p.description,
         p.format,
         p.price,
         p.image_url,
         p.demo_url,
         p.zip_storage_path,
         p.zip_file_name,
         p.zip_size_bytes
       FROM user_products up
       INNER JOIN products p ON p.id = up.product_id
       WHERE up.user_id = $1
       ORDER BY up.claimed_at DESC`,
      [userId]
    );
    return rows.map(serializeLibraryRow);
  },

  async findOwnership(userId, productId) {
    const { rows } = await query(
      `SELECT
         up.product_id,
         up.access_type,
         up.order_id,
         p.title,
         p.price,
         p.zip_storage_path,
         p.zip_file_name,
         p.zip_size_bytes
       FROM user_products up
       INNER JOIN products p ON p.id = up.product_id
       WHERE up.user_id = $1 AND up.product_id = $2
       LIMIT 1`,
      [userId, productId]
    );
    return rows[0] || null;
  },

  async recordFreeDownload(userId, productId) {
    const orderId = `FV-FREE-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    await query(
      `INSERT INTO user_products (user_id, product_id, order_id, access_type, amount_paid)
       VALUES ($1, $2, $3, 'free', 0)
       ON CONFLICT (user_id, product_id) DO NOTHING`,
      [userId, productId, orderId]
    );
    return this.listByUser(userId);
  },
};

export default UserProductModel;
