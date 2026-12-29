import { query } from '../config/db.js';

function formatFeedbackRow(row) {
  return {
    id: `fb-${row.id}`,
    name: row.author_name || 'Student',
    meta:
      [
        [row.year_of_study, row.branch].filter(Boolean).join(' '),
        row.college,
      ]
        .filter(Boolean)
        .join(' · ') || 'Campus Student',
    rating: Number(row.rating),
    quote: row.message,
    createdAt: row.created_at,
  };
}

const StudentFeedbackModel = {
  async create({ userId, rating, message }) {
    const { rows } = await query(
      `WITH inserted AS (
         INSERT INTO student_feedbacks (user_id, rating, message)
         VALUES ($1, $2, $3)
         RETURNING id, user_id, rating, message, created_at
       )
       SELECT
         i.id,
         i.rating,
         i.message,
         i.created_at,
         u.full_name AS author_name,
         u.year_of_study,
         u.branch,
         u.college
       FROM inserted i
       INNER JOIN users u ON u.id = i.user_id`,
      [userId, rating, message ? String(message).trim() : null]
    );
    return formatFeedbackRow(rows[0]);
  },

  async addMessageOnly({ userId, message }) {
    const { rows } = await query(
      `WITH updated AS (
         UPDATE student_feedbacks
         SET message = $2
         WHERE user_id = $1 AND message IS NULL
         RETURNING id, user_id, rating, message, created_at
       )
       SELECT
         u_row.id,
         u_row.rating,
         u_row.message,
         u_row.created_at,
         u.full_name AS author_name,
         u.year_of_study,
         u.branch,
         u.college
       FROM updated u_row
       INNER JOIN users u ON u.id = u_row.user_id`,
      [userId, String(message).trim()]
    );
    return rows[0] ? formatFeedbackRow(rows[0]) : null;
  },

  async findByUserId(userId) {
    const { rows } = await query(
      `SELECT
         sf.id,
         sf.rating,
         sf.message,
         sf.created_at,
         u.full_name AS author_name,
         u.year_of_study,
         u.branch,
         u.college
       FROM student_feedbacks sf
       INNER JOIN users u ON u.id = sf.user_id
       WHERE sf.user_id = $1
       LIMIT 1`,
      [userId]
    );
    return rows[0] ? formatFeedbackRow(rows[0]) : null;
  },

  async listPublic(limit = 30) {
    const { rows } = await query(
      `SELECT
         sf.id,
         sf.rating,
         sf.message,
         sf.created_at,
         u.full_name AS author_name,
         u.year_of_study,
         u.branch,
         u.college
       FROM student_feedbacks sf
       INNER JOIN users u ON u.id = sf.user_id
       WHERE u.is_active = TRUE
         AND sf.message IS NOT NULL
         AND char_length(trim(sf.message)) >= 5
       ORDER BY sf.created_at DESC
       LIMIT $1`,
      [limit]
    );
    return rows.map(formatFeedbackRow);
  },
};

export default StudentFeedbackModel;
