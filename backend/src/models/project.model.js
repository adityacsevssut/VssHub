import crypto from 'node:crypto';
import { query, withTransaction } from '../config/db.js';

const PROJECT_SELECT_COLUMNS = `
  pr.id,
  pr.project_code,
  pr.student_id,
  pr.freelancer_id,
  pr.freelancer_user_id,
  pr.freelancer_name,
  pr.freelancer_role,
  pr.freelancer_domain,
  pr.freelancer_college,
  pr.freelancer_branch,
  pr.student_name,
  pr.student_email,
  pr.project_title,
  pr.requirement,
  pr.request_accepted,
  pr.accepted_at,
  pr.starting_price,
  pr.total_price,
  pr.total_phases,
  pr.completed_phases,
  pr.advance_enabled,
  pr.advance_paid,
  pr.advance_paid_amount,
  pr.final_paid,
  pr.final_subtotal,
  pr.final_platform_fee,
  pr.final_tax,
  pr.final_paid_total,
  pr.zip_storage_path,
  pr.zip_file_name,
  pr.zip_size_bytes,
  pr.zip_downloaded,
  pr.zip_downloaded_at,
  pr.delivered_at,
  pr.student_deleted_chat,
  pr.chat_terminated,
  pr.chat_terminated_at,
  pr.chat_terminated_by,
  pr.chat_terminated_by_role,
  pr.session_expires_at,
  pr.created_at,
  pr.updated_at,
  su.avatar_url AS student_avatar,
  su.last_seen_at AS student_last_seen_at,
  COALESCE(fp.avatar_url, fu.avatar_url) AS freelancer_avatar,
  fu.last_seen_at AS freelancer_last_seen_at,
  COALESCE(fp.rating, 5.0)::numeric(2,1) AS freelancer_rating
`;

const PROJECT_JOINS = `
  FROM project_requests pr
  LEFT JOIN users su ON su.id = pr.student_id
  LEFT JOIN users fu ON fu.id = pr.freelancer_user_id
  LEFT JOIN freelancer_profiles fp ON fp.id = pr.freelancer_id
`;

function generateProjectCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `FYV-PRJ-${suffix}`;
}

export function formatProjectDateLabel(rawDate) {
  if (!rawDate) return '';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

/**
 * Projects a DB row for a specific viewer without leaking private emails or storage paths.
 */
export function mapProjectForViewer(
  row,
  { viewerUserId, isUserOnlineFn = () => false, unreadCount = 0, lastMessage = null } = {}
) {
  if (!row) return null;
  const isFreelancerViewer = viewerUserId && row.freelancer_user_id === viewerUserId;
  const studentOnline = Boolean(isUserOnlineFn(row.student_id));
  const freelancerOnline = Boolean(isUserOnlineFn(row.freelancer_user_id));

  return {
    id: row.id,
    projectCode: row.project_code,
    studentId: row.student_id,
    freelancerId: row.freelancer_id,
    freelancerUserId: row.freelancer_user_id,

    freelancerName: row.freelancer_name,
    freelancerAvatar: row.freelancer_avatar || '',
    freelancerRole: row.freelancer_role || '',
    freelancerDomain: row.freelancer_domain || '',
    freelancerCollege: row.freelancer_college || '',
    freelancerBranch: row.freelancer_branch || '',
    freelancerRating: Number(row.freelancer_rating ?? 5.0),
    freelancerOnline,
    freelancerLastSeen: row.freelancer_last_seen_at
      ? new Date(row.freelancer_last_seen_at).toISOString()
      : '',

    studentName: row.student_name,
    // Expose client email strictly to the owning freelancer (never broadcast to third parties)
    studentEmail: isFreelancerViewer ? row.student_email : '',
    studentAvatar: row.student_avatar || '',
    studentOnline,
    studentLastSeen: row.student_last_seen_at
      ? new Date(row.student_last_seen_at).toISOString()
      : '',

    projectTitle: row.project_title,
    requirement: row.requirement || '',
    createdAt: formatProjectDateLabel(row.created_at),
    createdAtIso: row.created_at ? new Date(row.created_at).toISOString() : null,
    updatedAtIso: row.updated_at ? new Date(row.updated_at).toISOString() : null,

    requestAccepted: Boolean(row.request_accepted),
    acceptedAt: row.accepted_at ? new Date(row.accepted_at).toISOString() : null,
    startingPrice: Number(row.starting_price ?? 0),
    totalPrice: Number(row.total_price ?? 0),
    totalPhases: Number(row.total_phases ?? 2),
    completedPhases: Number(row.completed_phases ?? 0),
    advanceEnabled: Boolean(row.advance_enabled),

    advancePaid: Boolean(row.advance_paid),
    advancePaidAmount: Number(row.advance_paid_amount ?? 0),
    advanceVerificationStatus: row.advance_paid ? 'verified' : 'static_preview',
    finalPaid: Boolean(row.final_paid),
    finalSubtotal:
      row.final_subtotal !== null && row.final_subtotal !== undefined
        ? Number(row.final_subtotal)
        : null,
    finalPlatformFee:
      row.final_platform_fee !== null && row.final_platform_fee !== undefined
        ? Number(row.final_platform_fee)
        : null,
    finalTax:
      row.final_tax !== null && row.final_tax !== undefined
        ? Number(row.final_tax)
        : null,
    finalPaidTotal:
      row.final_paid_total !== null && row.final_paid_total !== undefined
        ? Number(row.final_paid_total)
        : null,
    finalVerificationStatus: row.final_paid ? 'verified' : 'static_preview',

    hasUploadedZip: Boolean(row.zip_storage_path),
    zipFileName: row.zip_file_name || '',
    zipSizeBytes: row.zip_size_bytes ? Number(row.zip_size_bytes) : null,
    zipDownloaded: Boolean(row.zip_downloaded),
    zipDownloadedAt: row.zip_downloaded_at
      ? new Date(row.zip_downloaded_at).toISOString()
      : null,
    deliveredAt: row.delivered_at ? new Date(row.delivered_at).toISOString() : null,
    deletedByStudent: Boolean(row.student_deleted_chat),
    chatTerminated: Boolean(row.chat_terminated),
    chatTerminatedAt: row.chat_terminated_at
      ? new Date(row.chat_terminated_at).toISOString()
      : null,
    chatTerminatedByRole: row.chat_terminated_by_role || null,
    sessionExpiresAt: row.session_expires_at
      ? new Date(row.session_expires_at).toISOString()
      : null,

    unreadCount: Number(unreadCount || 0),
    lastMessage: lastMessage || null,
  };
}

export function mapMessageRow(row, { viewerUserId = null, signedUrl = '' } = {}) {
  if (!row) return null;
  const expiresAtIso = row.attachment_expires_at
    ? new Date(row.attachment_expires_at).toISOString()
    : null;
  const deletedAtIso = row.attachment_deleted_at
    ? new Date(row.attachment_deleted_at).toISOString()
    : null;
  const isExpired = Boolean(
    deletedAtIso ||
      (row.attachment_kind === 'image' &&
        row.attachment_expires_at &&
        new Date(row.attachment_expires_at).getTime() <= Date.now())
  );

  const attachment =
    row.attachment_kind && (row.attachment_storage_path || deletedAtIso)
      ? {
          kind: row.attachment_kind,
          name: row.attachment_name || (row.attachment_kind === 'image' ? 'Image' : 'File'),
          size: Number(row.attachment_size_bytes ?? 0),
          sizeBytes: Number(row.attachment_size_bytes ?? 0),
          mimeType: row.attachment_mime_type || 'application/octet-stream',
          storagePath: isExpired ? '' : row.attachment_storage_path || '',
          url: isExpired ? '' : signedUrl || '',
          expiresAt: expiresAtIso,
          deletedAt: deletedAtIso,
          isExpired,
        }
      : null;

  return {
    id: row.id,
    projectId: row.project_id,
    senderId: row.sender_id,
    sender: viewerUserId ? (row.sender_id === viewerUserId ? 'me' : 'peer') : undefined,
    text: row.text || '',
    attachment,
    readAt: row.read_at ? new Date(row.read_at).toISOString() : null,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
    time: row.created_at
      ? new Date(row.created_at).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Kolkata',
        })
      : '',
  };
}

const ProjectModel = {
  async findVerifiedFreelancerTarget(freelancerId) {
    const { rows } = await query(
      `SELECT
         fp.id,
         fp.user_id,
         fp.role_title,
         fp.domain,
         fp.starting_price,
         fp.is_active,
         fp.verification_status,
         u.full_name,
         u.college,
         u.branch,
         u.avatar_url AS user_avatar,
         fp.avatar_url AS profile_avatar
       FROM freelancer_profiles fp
       INNER JOIN users u ON u.id = fp.user_id
       WHERE fp.id = $1
         AND fp.is_active = TRUE
         AND fp.verification_status = 'verified'
         AND u.is_active = TRUE
       LIMIT 1`,
      [freelancerId]
    );
    return rows[0] || null;
  },

  async countPendingRequestsBetween(studentId, freelancerId) {
    const { rows } = await query(
      `SELECT COUNT(*)::int AS cnt
       FROM project_requests
       WHERE student_id = $1
         AND freelancer_id = $2
         AND request_accepted = FALSE
         AND student_deleted_chat = FALSE`,
      [studentId, freelancerId]
    );
    return Number(rows[0]?.cnt ?? 0);
  },

  async createRequest({
    studentId,
    studentName,
    studentEmail,
    freelancer,
    projectTitle,
    requirement,
  }) {
    const startingPrice = Math.max(1, Math.round(Number(freelancer.starting_price) || 149));
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const code = generateProjectCode();
      try {
        const { rows } = await query(
          `INSERT INTO project_requests (
             project_code, student_id, freelancer_id, freelancer_user_id,
             freelancer_name, freelancer_role, freelancer_domain, freelancer_college, freelancer_branch,
             student_name, student_email,
             project_title, requirement,
             starting_price, total_price, total_phases, completed_phases, advance_enabled
           )
           VALUES (
             $1, $2, $3, $4,
             $5, $6, $7, $8, $9,
             $10, $11,
             $12, $13,
             $14, $14, 2, 0, FALSE
           )
           RETURNING id`,
          [
            code,
            studentId,
            freelancer.id,
            freelancer.user_id,
            freelancer.full_name || 'Campus Freelancer',
            freelancer.role_title || '',
            freelancer.domain || freelancer.role_title || '',
            freelancer.college || '',
            freelancer.branch || '',
            studentName || 'Student',
            String(studentEmail || '').trim().toLowerCase(),
            projectTitle,
            requirement || '',
            startingPrice,
          ]
        );
        return this.findRawById(rows[0].id);
      } catch (err) {
        if (err?.code === '23505' && String(err?.constraint || '').includes('project_code')) {
          continue;
        }
        throw err;
      }
    }
    throw new Error('Could not generate a unique project code');
  },

  async findRawById(projectId) {
    const { rows } = await query(
      `SELECT ${PROJECT_SELECT_COLUMNS}
       ${PROJECT_JOINS}
       WHERE pr.id = $1
       LIMIT 1`,
      [projectId]
    );
    return rows[0] || null;
  },

  async listForUser(userId, { onlyActive = false } = {}) {
    const activeClause = onlyActive ? 'AND pr.final_paid = FALSE' : '';
    const { rows } = await query(
      `SELECT
         ${PROJECT_SELECT_COLUMNS},
         COALESCE(unread.unread_count, 0)::int AS unread_count,
         last_msg.id AS last_msg_id,
         last_msg.text AS last_msg_text,
         last_msg.attachment_kind AS last_msg_attachment_kind,
         last_msg.sender_id AS last_msg_sender_id,
         last_msg.created_at AS last_msg_created_at
       ${PROJECT_JOINS}
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS unread_count
         FROM project_messages pm
         WHERE pm.project_id = pr.id
           AND pm.sender_id <> $1
           AND pm.read_at IS NULL
       ) unread ON TRUE
       LEFT JOIN LATERAL (
         SELECT id, text, attachment_kind, sender_id, created_at
         FROM project_messages pm
         WHERE pm.project_id = pr.id
         ORDER BY pm.created_at DESC, pm.id DESC
         LIMIT 1
       ) last_msg ON TRUE
       WHERE (pr.student_id = $1 OR pr.freelancer_user_id = $1)
         ${activeClause}
       ORDER BY pr.updated_at DESC, pr.created_at DESC
       LIMIT 100`,
      [userId]
    );
    return rows;
  },

  async acceptRequest(projectId, freelancerUserId, { totalPrice, totalPhases, advanceEnabled }) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, freelancer_user_id, request_accepted, final_paid
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.freelancer_user_id !== freelancerUserId) return { status: 'forbidden' };
      if (row.request_accepted) return { status: 'already_accepted' };
      if (row.final_paid) return { status: 'completed' };

      await client.query(
        `UPDATE project_requests
         SET request_accepted = TRUE,
             accepted_at = NOW(),
             total_price = $2,
             total_phases = $3,
             advance_enabled = $4
         WHERE id = $1`,
        [projectId, totalPrice, totalPhases, Boolean(advanceEnabled)]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0] };
    });
  },

  async updateTerms(projectId, freelancerUserId, { totalPrice, totalPhases, advanceEnabled }) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, freelancer_user_id, request_accepted, completed_phases, advance_paid, final_paid
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.freelancer_user_id !== freelancerUserId) return { status: 'forbidden' };
      if (!row.request_accepted) return { status: 'not_accepted' };
      if (row.final_paid) return { status: 'completed' };
      if (totalPhases !== undefined && totalPhases < Number(row.completed_phases)) {
        return {
          status: 'invalid_phases',
          minPhases: Number(row.completed_phases),
        };
      }
      if (advanceEnabled === false && row.advance_paid) {
        return { status: 'advance_already_paid' };
      }

      await client.query(
        `UPDATE project_requests
         SET total_price = COALESCE($2, total_price),
             total_phases = COALESCE($3, total_phases),
             advance_enabled = COALESCE($4, advance_enabled)
         WHERE id = $1`,
        [
          projectId,
          totalPrice !== undefined ? totalPrice : null,
          totalPhases !== undefined ? totalPhases : null,
          advanceEnabled !== undefined ? Boolean(advanceEnabled) : null,
        ]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0] };
    });
  },

  async completeNextPhase(projectId, freelancerUserId) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, freelancer_user_id, request_accepted, completed_phases, total_phases, final_paid
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.freelancer_user_id !== freelancerUserId) return { status: 'forbidden' };
      if (!row.request_accepted) return { status: 'not_accepted' };
      if (row.final_paid) return { status: 'completed' };
      if (Number(row.completed_phases) >= Number(row.total_phases)) {
        return { status: 'all_done' };
      }

      await client.query(
        `UPDATE project_requests
         SET completed_phases = completed_phases + 1
         WHERE id = $1`,
        [projectId]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0] };
    });
  },

  async attachDeliverableZip(projectId, freelancerUserId, { storagePath, fileName, sizeBytes }) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, freelancer_user_id, request_accepted, zip_storage_path
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.freelancer_user_id !== freelancerUserId) return { status: 'forbidden' };
      if (!row.request_accepted) return { status: 'not_accepted' };

      const oldPath = row.zip_storage_path;
      await client.query(
        `UPDATE project_requests
         SET zip_storage_path = $2,
             zip_file_name = $3,
             zip_size_bytes = $4
         WHERE id = $1`,
        [projectId, storagePath, fileName, sizeBytes]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0], oldStoragePath: oldPath };
    });
  },

  async markZipDownloaded(projectId, studentId) {
    const { rows } = await query(
      `UPDATE project_requests
       SET zip_downloaded = TRUE,
           zip_downloaded_at = COALESCE(zip_downloaded_at, NOW())
       WHERE id = $1 AND student_id = $2
       RETURNING id`,
      [projectId, studentId]
    );
    return rows.length > 0;
  },

  /**
   * TEMPORARY payment bypass for pre-Razorpay testing:
   * Completes the project strictly after all phases are done AND a real ZIP is uploaded.
   */
  async completeWithoutPayment(projectId, studentId) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT
           id, student_id, request_accepted, total_price, advance_paid,
           advance_paid_amount, completed_phases, total_phases,
           final_paid, zip_storage_path
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.student_id !== studentId) return { status: 'forbidden' };
      if (!row.request_accepted) return { status: 'not_accepted' };
      if (row.final_paid) return { status: 'already_completed' };
      if (Number(row.completed_phases) < Number(row.total_phases)) {
        return { status: 'phases_incomplete' };
      }
      if (!row.zip_storage_path) {
        return { status: 'zip_missing' };
      }

      const deducted = row.advance_paid ? Number(row.advance_paid_amount) || 0 : 0;
      const subtotal = Math.max(0, Number(row.total_price || 0) - deducted);
      const platformFee = subtotal > 0 ? Math.max(5, Math.round(subtotal * 0.05)) : 0;
      const tax = subtotal > 0 ? Math.round((subtotal + platformFee) * 0.18) : 0;
      const finalTotal = subtotal + platformFee + tax;

      await client.query(
        `UPDATE project_requests
         SET final_paid = TRUE,
             final_subtotal = $2,
             final_platform_fee = $3,
             final_tax = $4,
             final_paid_total = $5,
             delivered_at = COALESCE(delivered_at, NOW()),
             session_expires_at = COALESCE(session_expires_at, NOW() + INTERVAL '40 minutes')
         WHERE id = $1`,
        [projectId, subtotal, platformFee, tax, finalTotal]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0] };
    });
  },

  async markStudentDeletedChat(projectId, studentId) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, student_id, final_paid, zip_downloaded
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      if (row.student_id !== studentId) return { status: 'forbidden' };
      if (!row.final_paid || !row.zip_downloaded) return { status: 'not_ready' };

      await client.query(
        `UPDATE project_requests
         SET student_deleted_chat = TRUE
         WHERE id = $1`,
        [projectId]
      );

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0] };
    });
  },

  async listMessages(projectId, { limit = 40, before = null } = {}) {
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 40));
    const params = [projectId, safeLimit + 1];
    const cursorClause = before ? `AND created_at < $3` : '';
    if (before) params.push(before);

    const { rows } = await query(
      `SELECT
         id, project_id, sender_id, text,
         attachment_kind, attachment_name, attachment_size_bytes,
         attachment_mime_type, attachment_storage_path,
         attachment_expires_at, attachment_deleted_at,
         read_at, created_at
       FROM project_messages
       WHERE project_id = $1
         ${cursorClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $2`,
      params
    );

    const hasMore = rows.length > safeLimit;
    const sliced = hasMore ? rows.slice(0, safeLimit) : rows;
    // Reverse to chronological ascending order for chat rendering
    sliced.reverse();
    const nextBefore =
      hasMore && sliced[0]?.created_at
        ? new Date(sliced[0].created_at).toISOString()
        : null;

    return { messages: sliced, hasMore, nextBefore };
  },

  async createMessage({ projectId, senderId, text, attachment = null }) {
    const { rows } = await query(
      `INSERT INTO project_messages (
         project_id, sender_id, text,
         attachment_kind, attachment_name, attachment_size_bytes,
         attachment_mime_type, attachment_storage_path, attachment_expires_at
       )
       VALUES (
         $1, $2, $3,
         $4, $5, $6,
         $7, $8,
         CASE WHEN $4 = 'image' THEN NOW() + INTERVAL '48 hours' ELSE NULL END
       )
       RETURNING
         id, project_id, sender_id, text,
         attachment_kind, attachment_name, attachment_size_bytes,
         attachment_mime_type, attachment_storage_path,
         attachment_expires_at, attachment_deleted_at,
         read_at, created_at`,
      [
        projectId,
        senderId,
        text ? text : null,
        attachment ? attachment.kind : null,
        attachment ? attachment.name : null,
        attachment ? attachment.sizeBytes : null,
        attachment ? attachment.mimeType : null,
        attachment ? attachment.storagePath : null,
      ]
    );
    // Bump parent updated_at so threads sort by recent activity
    await query(`UPDATE project_requests SET updated_at = NOW() WHERE id = $1`, [projectId]);
    return rows[0];
  },

  async findMessageAttachment(projectId, storagePath) {
    const { rows } = await query(
      `SELECT
         id, attachment_name, attachment_kind, attachment_storage_path,
         attachment_expires_at, attachment_deleted_at
       FROM project_messages
       WHERE project_id = $1
         AND attachment_storage_path = $2
       LIMIT 1`,
      [projectId, storagePath]
    );
    return rows[0] || null;
  },

  async findExpiredChatImages(limit = 100) {
    const safeLimit = Math.min(200, Math.max(1, Number(limit) || 100));
    const { rows } = await query(
      `SELECT id, attachment_storage_path
       FROM project_messages
       WHERE attachment_kind = 'image'
         AND attachment_storage_path IS NOT NULL
         AND attachment_deleted_at IS NULL
         AND attachment_expires_at IS NOT NULL
         AND attachment_expires_at <= NOW()
       ORDER BY attachment_expires_at ASC
       LIMIT $1`,
      [safeLimit]
    );
    return rows;
  },

  async markAttachmentsDeleted(messageIds = []) {
    if (!Array.isArray(messageIds) || messageIds.length === 0) return 0;
    const res = await query(
      `UPDATE project_messages
       SET attachment_storage_path = NULL,
           attachment_deleted_at = NOW()
       WHERE id = ANY($1::uuid[])
         AND attachment_deleted_at IS NULL`,
      [messageIds]
    );
    return res.rowCount || 0;
  },

  async terminateChat(projectId, userId) {
    return withTransaction(async (client) => {
      const check = await client.query(
        `SELECT id, student_id, freelancer_user_id, final_paid, chat_terminated
         FROM project_requests
         WHERE id = $1
         LIMIT 1
         FOR UPDATE`,
        [projectId]
      );
      const row = check.rows[0];
      if (!row) return { status: 'not_found' };
      const isStudent = row.student_id === userId;
      const isFreelancer = row.freelancer_user_id === userId;
      if (!isStudent && !isFreelancer) return { status: 'forbidden' };
      if (!row.final_paid) return { status: 'not_completed' };
      if (row.chat_terminated) return { status: 'already_terminated' };

      const roleLabel = isFreelancer ? 'freelancer' : 'student';

      await client.query(
        `UPDATE project_requests
         SET chat_terminated = TRUE,
             chat_terminated_at = NOW(),
             chat_terminated_by = $2,
             chat_terminated_by_role = $3
         WHERE id = $1`,
        [projectId, userId, roleLabel]
      );

      // Collect & clear remaining private chat bucket paths for this thread (never touches project-zips/)
      const attachRes = await client.query(
        `SELECT id, attachment_storage_path
         FROM project_messages
         WHERE project_id = $1
           AND attachment_storage_path IS NOT NULL
           AND attachment_deleted_at IS NULL`,
        [projectId]
      );
      const pathsToDelete = attachRes.rows
        .map((r) => r.attachment_storage_path)
        .filter((p) => p && p.startsWith('chat/'));

      if (attachRes.rows.length > 0) {
        const ids = attachRes.rows.map((r) => r.id);
        await client.query(
          `UPDATE project_messages
           SET attachment_storage_path = NULL,
               attachment_deleted_at = NOW()
           WHERE id = ANY($1::uuid[])`,
          [ids]
        );
      }

      const full = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = $1
         LIMIT 1`,
        [projectId]
      );
      return { status: 'ok', row: full.rows[0], pathsToDelete };
    });
  },

  async terminateExpiredSessions(limit = 50) {
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    return withTransaction(async (client) => {
      const dueRes = await client.query(
        `SELECT id
         FROM project_requests
         WHERE final_paid = TRUE
           AND chat_terminated = FALSE
           AND session_expires_at IS NOT NULL
           AND session_expires_at <= NOW()
         ORDER BY session_expires_at ASC
         LIMIT $1
         FOR UPDATE SKIP LOCKED`,
        [safeLimit]
      );
      if (dueRes.rows.length === 0) {
        return { rows: [], pathsToDelete: [] };
      }

      const projectIds = dueRes.rows.map((r) => r.id);
      await client.query(
        `UPDATE project_requests
         SET chat_terminated = TRUE,
             chat_terminated_at = NOW(),
             chat_terminated_by_role = 'system'
         WHERE id = ANY($1::uuid[])`,
        [projectIds]
      );

      // Clear remaining private chat attachments (never touches project-zips/)
      const attachRes = await client.query(
        `SELECT id, attachment_storage_path
         FROM project_messages
         WHERE project_id = ANY($1::uuid[])
           AND attachment_storage_path IS NOT NULL
           AND attachment_deleted_at IS NULL`,
        [projectIds]
      );
      const pathsToDelete = attachRes.rows
        .map((r) => r.attachment_storage_path)
        .filter((p) => p && p.startsWith('chat/'));

      if (attachRes.rows.length > 0) {
        const msgIds = attachRes.rows.map((r) => r.id);
        await client.query(
          `UPDATE project_messages
           SET attachment_storage_path = NULL,
               attachment_deleted_at = NOW()
           WHERE id = ANY($1::uuid[])`,
          [msgIds]
        );
      }

      const fullRes = await client.query(
        `SELECT ${PROJECT_SELECT_COLUMNS}
         ${PROJECT_JOINS}
         WHERE pr.id = ANY($1::uuid[])`,
        [projectIds]
      );
      return { rows: fullRes.rows, pathsToDelete };
    });
  },

  async markMessagesRead(projectId, readerUserId) {
    const { rows } = await query(
      `UPDATE project_messages
       SET read_at = NOW()
       WHERE project_id = $1
         AND sender_id <> $2
         AND read_at IS NULL
       RETURNING id, read_at`,
      [projectId, readerUserId]
    );
    return {
      count: rows.length,
      readAt: rows[0]?.read_at ? new Date(rows[0].read_at).toISOString() : new Date().toISOString(),
    };
  },

  async touchUserLastSeen(userId) {
    const { rows } = await query(
      `UPDATE users
       SET last_seen_at = NOW()
       WHERE id = $1
       RETURNING last_seen_at`,
      [userId]
    );
    return rows[0]?.last_seen_at ? new Date(rows[0].last_seen_at).toISOString() : new Date().toISOString();
  },

  async getAcceptedPeerUserIds(userId) {
    const { rows } = await query(
      `SELECT DISTINCT
         CASE
           WHEN student_id = $1 THEN freelancer_user_id
           ELSE student_id
         END AS peer_id
       FROM project_requests
       WHERE (student_id = $1 OR freelancer_user_id = $1)
         AND request_accepted = TRUE`,
      [userId]
    );
    return rows.map((r) => r.peer_id).filter(Boolean);
  },
};

export default ProjectModel;
