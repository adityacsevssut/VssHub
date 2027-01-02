import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

function slugifyId(categoryId, title) {
  const prefix = String(categoryId || 'tpl')
    .replace(/[^a-z0-9]+/gi, '-')
    .toLowerCase()
    .slice(0, 18);
  const base = String(title || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${prefix}-${base || 'template'}-${suffix}`;
}

const PRODUCT_SELECT = `
  p.id,
  p.category_id,
  p.sub_domain,
  p.dsa_main_filter,
  p.dsa_sub_filter,
  p.dsa_resource_type,
  p.title,
  p.description,
  p.format,
  p.badge,
  p.price,
  p.original_price,
  p.image_url,
  p.images,
  p.image_storage_paths,
  p.demo_url,
  p.download_url,
  p.zip_storage_path,
  p.zip_file_name,
  p.zip_size_bytes,
  p.tech_stack,
  p.notes_details,
  p.what_you_get,
  p.is_published,
  p.created_by,
  owner_u.full_name AS owner_name,
  owner_u.email AS owner_email,
  owner_u.role AS owner_role,
  p.created_at,
  p.updated_at,
  COALESCE(pr_agg.rating_avg, 5.0) AS rating_avg,
  COALESCE(pr_agg.rating_count, 0)::int AS rating_count
`;

const PRODUCT_RATING_JOIN = `
  LEFT JOIN users owner_u ON owner_u.id = p.created_by
  LEFT JOIN (
    SELECT
      product_id,
      ROUND(AVG(rating)::numeric, 1) AS rating_avg,
      COUNT(*)::int AS rating_count
    FROM product_ratings
    GROUP BY product_id
  ) pr_agg ON pr_agg.product_id = p.id
`;

export function serializeProduct(
  row,
  { includePrivate = false, viewerUserId = null, viewerIsDeveloper = false } = {}
) {
  if (!row) return null;
  const price = Number(row.price ?? 0);
  const originalPrice =
    row.original_price !== null && row.original_price !== undefined
      ? Number(row.original_price)
      : undefined;
  const isPortfolio = row.category_id === 'personal-portfolio';
  const isDsa = row.category_id === 'dsa-coding';
  const supportsGallery =
    row.category_id === 'resume-cv' || row.category_id === 'ai-products';
  const images = supportsGallery
    ? Array.isArray(row.images) && row.images.length > 0
      ? row.images
      : row.image_url
        ? [row.image_url]
        : []
    : row.image_url
      ? [row.image_url]
      : [];
  const topics =
    isDsa && row.dsa_main_filter
      ? {
          [row.dsa_main_filter]: row.dsa_sub_filter ? [row.dsa_sub_filter] : [],
        }
      : undefined;

  const base = {
    id: row.id,
    categoryId: row.category_id,
    subDomain: row.sub_domain,
    subType:
      row.category_id === 'resume-cv' ||
      row.category_id === 'ai-products' ||
      row.category_id === 'personal-portfolio'
        ? row.sub_domain
        : undefined,
    dsaMainFilter: isDsa ? row.dsa_main_filter || '' : '',
    dsaSubFilter: isDsa ? row.dsa_sub_filter || '' : '',
    resourceType: isDsa ? row.dsa_resource_type || undefined : undefined,
    topics,
    title: row.title,
    description: row.description,
    format: row.format,
    badge: row.badge || (price === 0 ? 'FREE' : 'NEW'),
    price,
    originalPrice: !price ? undefined : originalPrice,
    rating: Number(row.rating_avg ?? 5.0),
    reviews: Number(row.rating_count ?? 0),
    image: row.image_url,
    images,
    demoUrl: isPortfolio ? row.demo_url || '' : '',
    downloadUrl: row.download_url || '',
    hasZip: Boolean(row.zip_storage_path),
    zipFileName: row.zip_file_name || '',
    zipSizeBytes:
      row.zip_size_bytes !== null && row.zip_size_bytes !== undefined
        ? Number(row.zip_size_bytes)
        : null,
    techStack: isPortfolio && Array.isArray(row.tech_stack) ? row.tech_stack : [],
    notesDetails:
      isDsa && row.dsa_resource_type === 'notes'
        ? row.notes_details || undefined
        : undefined,
    whatYouGet:
      isDsa && row.dsa_resource_type === 'practice'
        ? row.what_you_get || undefined
        : undefined,
    isPublished: Boolean(row.is_published),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };

  if (includePrivate) {
    const ownerEmail = String(row.owner_email || '').trim().toLowerCase();
    const ownerIsDeveloper =
      Boolean(ownerEmail) &&
      Array.isArray(env.DEVELOPER_EMAILS) &&
      env.DEVELOPER_EMAILS.includes(ownerEmail);
    base.imageStoragePaths = Array.isArray(row.image_storage_paths)
      ? row.image_storage_paths
      : [];
    base.zipStoragePath = row.zip_storage_path || '';
    base.createdBy = row.created_by || null;
    base.ownerName = row.owner_name || (ownerIsDeveloper ? 'Developer' : 'Fyvora');
    base.ownerRole = ownerIsDeveloper ? 'developer' : row.owner_role || 'unknown';
    base.ownerIsDeveloper = ownerIsDeveloper;
    base.canEdit = Boolean(
      viewerIsDeveloper ||
        (viewerUserId && row.created_by && row.created_by === viewerUserId)
    );
  }
  return base;
}

const ProductModel = {
  async listPublished({ categoryId = null, limit = 10, offset = 0 } = {}) {
    const safeLimit = Math.max(1, Math.min(50, Math.floor(Number(limit) || 10)));
    const safeOffset = Math.max(0, Math.floor(Number(offset) || 0));

    // 2 parallel round-trips instead of 3: grouped category counts already give exact `total`
    // for both filtered and unfiltered calls; LEFT JOIN aggregate eliminates 2N correlated subqueries.
    const [rowsRes, countsByCatRes] = await Promise.all([
      categoryId
        ? query(
            `SELECT ${PRODUCT_SELECT}
             FROM products p
             ${PRODUCT_RATING_JOIN}
             WHERE p.is_published = TRUE AND p.category_id = $1
             ORDER BY p.created_at DESC
             LIMIT $2 OFFSET $3`,
            [categoryId, safeLimit, safeOffset]
          )
        : query(
            `SELECT ${PRODUCT_SELECT}
             FROM products p
             ${PRODUCT_RATING_JOIN}
             WHERE p.is_published = TRUE
             ORDER BY p.created_at DESC
             LIMIT $1 OFFSET $2`,
            [safeLimit, safeOffset]
          ),
      query(
        `SELECT category_id, COUNT(*)::int AS cnt
         FROM products
         WHERE is_published = TRUE
         GROUP BY category_id`
      ),
    ]);

    const counts = {};
    let allTotal = 0;
    for (const r of countsByCatRes.rows) {
      const n = Number(r.cnt || 0);
      counts[r.category_id] = n;
      allTotal += n;
    }

    return {
      rows: rowsRes.rows,
      total: categoryId ? (counts[categoryId] || 0) : allTotal,
      counts,
      limit: safeLimit,
      offset: safeOffset,
    };
  },

  async listAll({ categoryId = null } = {}) {
    if (categoryId) {
      const { rows } = await query(
        `SELECT ${PRODUCT_SELECT}
         FROM products p
         ${PRODUCT_RATING_JOIN}
         WHERE p.category_id = $1
         ORDER BY p.updated_at DESC, p.created_at DESC`,
        [categoryId]
      );
      return rows;
    }
    const { rows } = await query(
      `SELECT ${PRODUCT_SELECT}
       FROM products p
       ${PRODUCT_RATING_JOIN}
       ORDER BY p.updated_at DESC, p.created_at DESC`
    );
    return rows;
  },

  async findById(id, { includeDrafts = false } = {}) {
    const { rows } = await query(
      `SELECT ${PRODUCT_SELECT}
       FROM products p
       ${PRODUCT_RATING_JOIN}
       WHERE p.id = $1 ${includeDrafts ? '' : 'AND p.is_published = TRUE'}
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create(userId, payload) {
    const id = payload.id || slugifyId(payload.categoryId, payload.title);
    const isPortfolio = payload.categoryId === 'personal-portfolio';
    const isDsa = payload.categoryId === 'dsa-coding';
    const supportsGallery =
      payload.categoryId === 'resume-cv' || payload.categoryId === 'ai-products';
    const price = Number(payload.price ?? 0);
    const imagesList = supportsGallery
      ? Array.from(new Set([payload.imageUrl, ...(payload.images || [])].filter(Boolean))).slice(0, 4)
      : [payload.imageUrl];

    const { rows } = await query(
      `INSERT INTO products (
         id, category_id, sub_domain, dsa_main_filter, dsa_sub_filter, dsa_resource_type,
         title, description, format, badge, price, original_price,
         image_url, images, image_storage_paths, demo_url, download_url,
         zip_storage_path, zip_file_name, zip_size_bytes,
         tech_stack, notes_details, what_you_get, is_published, created_by
       )
       VALUES (
         $1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), NULLIF($6, ''),
         $7, $8, $9, NULLIF($10, ''), $11, $12,
         $13, $14, $15, NULLIF($16, ''), NULLIF($17, ''),
         NULLIF($18, ''), NULLIF($19, ''), $20,
         $21, $22::jsonb, $23::jsonb, $24, $25
       )
       RETURNING id`,
      [
        id,
        payload.categoryId,
        payload.subDomain,
        isDsa ? payload.dsaMainFilter || '' : '',
        isDsa ? payload.dsaSubFilter || '' : '',
        isDsa ? payload.dsaResourceType || '' : '',
        payload.title,
        payload.description,
        payload.format,
        payload.badge || '',
        price,
        price > 0 && payload.originalPrice !== undefined && payload.originalPrice !== null
          ? Number(payload.originalPrice)
          : null,
        payload.imageUrl,
        imagesList,
        payload.imageStoragePaths || [],
        isPortfolio ? payload.demoUrl || '' : '',
        payload.downloadUrl || '',
        payload.zipStoragePath || '',
        payload.zipFileName || '',
        payload.zipStoragePath && payload.zipSizeBytes !== null && payload.zipSizeBytes !== undefined
          ? Number(payload.zipSizeBytes)
          : null,
        isPortfolio ? payload.techStack || [] : [],
        isDsa && payload.dsaResourceType === 'notes' && payload.notesDetails
          ? JSON.stringify(payload.notesDetails)
          : null,
        isDsa && payload.dsaResourceType === 'practice' && payload.whatYouGet
          ? JSON.stringify(payload.whatYouGet)
          : null,
        payload.isPublished !== false,
        userId,
      ]
    );
    return this.findById(rows[0].id, { includeDrafts: true });
  },

  async update(id, payload) {
    const isPortfolio = payload.categoryId === 'personal-portfolio';
    const isDsa = payload.categoryId === 'dsa-coding';
    const supportsGallery =
      payload.categoryId === 'resume-cv' || payload.categoryId === 'ai-products';
    const price = Number(payload.price ?? 0);
    const imagesList = supportsGallery
      ? Array.from(new Set([payload.imageUrl, ...(payload.images || [])].filter(Boolean))).slice(0, 4)
      : [payload.imageUrl];

    const { rows } = await query(
      `UPDATE products SET
         category_id = $2,
         sub_domain = $3,
         dsa_main_filter = NULLIF($4, ''),
         dsa_sub_filter = NULLIF($5, ''),
         dsa_resource_type = NULLIF($6, ''),
         title = $7,
         description = $8,
         format = $9,
         badge = NULLIF($10, ''),
         price = $11,
         original_price = $12,
         image_url = $13,
         images = $14,
         image_storage_paths = $15,
         demo_url = NULLIF($16, ''),
         download_url = NULLIF($17, ''),
         zip_storage_path = NULLIF($18, ''),
         zip_file_name = NULLIF($19, ''),
         zip_size_bytes = $20,
         tech_stack = $21,
         notes_details = $22::jsonb,
         what_you_get = $23::jsonb,
         is_published = $24
       WHERE id = $1
       RETURNING id`,
      [
        id,
        payload.categoryId,
        payload.subDomain,
        isDsa ? payload.dsaMainFilter || '' : '',
        isDsa ? payload.dsaSubFilter || '' : '',
        isDsa ? payload.dsaResourceType || '' : '',
        payload.title,
        payload.description,
        payload.format,
        payload.badge || '',
        price,
        price > 0 && payload.originalPrice !== undefined && payload.originalPrice !== null
          ? Number(payload.originalPrice)
          : null,
        payload.imageUrl,
        imagesList,
        payload.imageStoragePaths || [],
        isPortfolio ? payload.demoUrl || '' : '',
        payload.downloadUrl || '',
        payload.zipStoragePath || '',
        payload.zipFileName || '',
        payload.zipStoragePath && payload.zipSizeBytes !== null && payload.zipSizeBytes !== undefined
          ? Number(payload.zipSizeBytes)
          : null,
        isPortfolio ? payload.techStack || [] : [],
        isDsa && payload.dsaResourceType === 'notes' && payload.notesDetails
          ? JSON.stringify(payload.notesDetails)
          : null,
        isDsa && payload.dsaResourceType === 'practice' && payload.whatYouGet
          ? JSON.stringify(payload.whatYouGet)
          : null,
        payload.isPublished !== false,
      ]
    );
    if (!rows[0]) return null;
    return this.findById(rows[0].id, { includeDrafts: true });
  },

  async deleteById(id) {
    const { rows } = await query(
      `DELETE FROM products
       WHERE id = $1
       RETURNING id, image_storage_paths, zip_storage_path`,
      [id]
    );
    return rows[0] || null;
  },
};

export default ProductModel;
