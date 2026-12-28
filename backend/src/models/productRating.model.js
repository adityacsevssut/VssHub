import { query } from '../config/db.js';

function formatProductRatingRow(row) {
  return {
    id: row.id,
    productId: row.product_id,
    rating: Number(row.rating),
    reviewText: row.review_text || '',
    name: row.author_name || 'Student',
    meta:
      [
        [row.year_of_study, row.branch].filter(Boolean).join(' '),
        row.college,
      ]
        .filter(Boolean)
        .join(' · ') || 'Campus Student',
    createdAt: row.created_at,
  };
}

const ProductRatingModel = {
  async create({ productId, userId, rating, reviewText = '' }) {
    const { rows } = await query(
      `WITH inserted AS (
         INSERT INTO product_ratings (product_id, user_id, rating, review_text)
         VALUES ($1, $2, $3, NULLIF($4, ''))
         RETURNING id, product_id, user_id, rating, review_text, created_at
       )
       SELECT
         i.id, i.product_id, i.rating, i.review_text, i.created_at,
         u.full_name AS author_name, u.year_of_study, u.branch, u.college
       FROM inserted i
       INNER JOIN users u ON u.id = i.user_id`,
      [productId, userId, rating, String(reviewText || '').trim()]
    );
    return formatProductRatingRow(rows[0]);
  },

  async listByProduct(productId, limit = 30) {
    const statsRes = await query(
      `SELECT
         COUNT(*)::int AS rating_count,
         ROUND(AVG(rating)::numeric, 1) AS avg_rating
       FROM product_ratings
       WHERE product_id = $1`,
      [productId]
    );
    const listRes = await query(
      `SELECT
         pr.id, pr.product_id, pr.rating, pr.review_text, pr.created_at,
         u.full_name AS author_name, u.year_of_study, u.branch, u.college
       FROM product_ratings pr
       INNER JOIN users u ON u.id = pr.user_id
       WHERE pr.product_id = $1 AND u.is_active = TRUE
       ORDER BY pr.created_at DESC
       LIMIT $2`,
      [productId, limit]
    );

    const ratingCount = Number(statsRes.rows[0]?.rating_count ?? 0);
    const avgRating =
      statsRes.rows[0]?.avg_rating !== null &&
      statsRes.rows[0]?.avg_rating !== undefined
        ? Number(statsRes.rows[0].avg_rating)
        : null;

    return {
      avgRating,
      ratingCount,
      ratings: listRes.rows.map(formatProductRatingRow),
    };
  },

  async listByUser(userId) {
    const { rows } = await query(
      `SELECT product_id, rating, review_text, created_at
       FROM product_ratings
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows.map((r) => ({
      productId: r.product_id,
      rating: Number(r.rating),
      reviewText: r.review_text || '',
      createdAt: r.created_at,
    }));
  },
};

export default ProductRatingModel;
