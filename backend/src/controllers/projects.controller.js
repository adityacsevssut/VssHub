import ProjectModel, {
  mapMessageRow,
  mapProjectForViewer,
} from '../models/project.model.js';
import {
  createSignedChatAttachmentUrl,
  createSignedChatFileUploadUrl,
  createSignedProductZipDownloadUrl,
  createSignedProjectZipUploadUrl,
  deletePrivateStorageObject,
  deletePrivateStorageObjects,
  uploadChatImage,
  verifyPrivateProjectZipSize,
} from '../services/storage.service.js';
import {
  emitChatTerminated,
  emitProjectUpdated,
  emitReadReceipt,
  isUserOnline,
  persistAndBroadcastMessage,
} from '../services/socket.service.js';
import AppError from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';

function assertNotAmbassador(user) {
  if (!user || user.role === 'ambassador') {
    throw new AppError(
      'Student Ambassador accounts cannot access project workspaces.',
      403,
      'FORBIDDEN_ROLE'
    );
  }
}

async function loadAuthorizedProject(projectId, userId, { requireAccepted = false } = {}) {
  const row = await ProjectModel.findRawById(projectId);
  if (!row) {
    throw new AppError('Project request not found.', 404, 'PROJECT_NOT_FOUND');
  }
  const isStudent = row.student_id === userId;
  const isFreelancer = row.freelancer_user_id === userId;
  if (!isStudent && !isFreelancer) {
    throw new AppError('You do not have access to this project.', 403, 'FORBIDDEN');
  }
  if (requireAccepted && !row.request_accepted) {
    throw new AppError(
      'Chat unlocks automatically once the freelancer accepts this request.',
      403,
      'CHAT_LOCKED'
    );
  }
  return { row, isStudent, isFreelancer };
}

function mapListRowForViewer(row, viewerUserId) {
  const lastMessage = row.last_msg_id
    ? {
        id: row.last_msg_id,
        senderId: row.last_msg_sender_id,
        preview:
          row.last_msg_text ||
          (row.last_msg_attachment_kind === 'image'
            ? 'Photo'
            : row.last_msg_attachment_kind === 'file'
              ? 'Attachment'
              : ''),
        attachmentKind: row.last_msg_attachment_kind || null,
        createdAt: row.last_msg_created_at
          ? new Date(row.last_msg_created_at).toISOString()
          : null,
      }
    : null;

  return mapProjectForViewer(row, {
    viewerUserId,
    isUserOnlineFn: isUserOnline,
    unreadCount: row.unread_count || 0,
    lastMessage,
  });
}

export const listMyProjects = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const onlyActive = req.query.view === 'active';
  const rows = await ProjectModel.listForUser(req.user.id, { onlyActive });

  const requests = rows
    .filter((row) => {
      if (row.student_id === req.user.id && row.student_deleted_chat) return false;
      return true;
    })
    .map((row) => mapListRowForViewer(row, req.user.id));

  const myProjects = rows
    .filter((row) => row.student_id === req.user.id && row.final_paid)
    .map((row) => mapListRowForViewer(row, req.user.id));

  const deliveredProjects = rows
    .filter((row) => row.freelancer_user_id === req.user.id && row.final_paid)
    .map((row) => mapListRowForViewer(row, req.user.id));

  sendSuccess(res, {
    message: 'Projects loaded',
    data: { requests, myProjects, deliveredProjects },
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row } = await loadAuthorizedProject(req.params.projectId, req.user.id);
  sendSuccess(res, {
    message: 'Project loaded',
    data: {
      project: mapProjectForViewer(row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const createProjectRequest = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  if (req.user.role === 'freelancer') {
    throw new AppError(
      "You are a freelancer, so you can't communicate with freelancers. Make a student account to chat.",
      403,
      'FREELANCER_REQUEST_BLOCKED'
    );
  }

  const { freelancerId, projectTitle, requirement } = req.body;
  const freelancer = await ProjectModel.findVerifiedFreelancerTarget(freelancerId);
  if (!freelancer) {
    throw new AppError(
      'This freelancer profile is unavailable or not yet verified.',
      404,
      'FREELANCER_NOT_FOUND'
    );
  }
  if (freelancer.user_id === req.user.id) {
    throw new AppError('You cannot send a project request to yourself.', 400, 'SELF_REQUEST');
  }

  const pendingCount = await ProjectModel.countPendingRequestsBetween(
    req.user.id,
    freelancer.id
  );
  if (pendingCount >= 3) {
    throw new AppError(
      'You already have 3 pending requests with this freelancer. Please wait for a response.',
      429,
      'TOO_MANY_PENDING_REQUESTS'
    );
  }

  const resolvedTitle =
    projectTitle ||
    `${freelancer.domain || freelancer.role_title || 'Custom'} Project`.slice(0, 160);

  const created = await ProjectModel.createRequest({
    studentId: req.user.id,
    studentName: req.user.fullName || 'User',
    studentEmail: req.user.email,
    freelancer,
    projectTitle: resolvedTitle,
    requirement,
  });

  emitProjectUpdated(created);

  sendSuccess(res, {
    statusCode: 201,
    message: `Request sent to ${freelancer.full_name}. Open Freelancers (Chat) in your account menu.`,
    data: {
      project: mapProjectForViewer(created, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const acceptProjectRequest = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { projectId } = req.params;
  const { totalPrice, totalPhases, advanceEnabled } = req.body;

  const result = await ProjectModel.acceptRequest(projectId, req.user.id, {
    totalPrice,
    totalPhases,
    advanceEnabled,
  });

  if (result.status === 'not_found') {
    throw new AppError('Project request not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the assigned freelancer can accept this request.', 403, 'FORBIDDEN');
  }
  if (result.status === 'already_accepted') {
    throw new AppError('This project request is already accepted.', 409, 'ALREADY_ACCEPTED');
  }
  if (result.status === 'completed') {
    throw new AppError('This project is already completed.', 409, 'PROJECT_COMPLETED');
  }

  emitProjectUpdated(result.row);

  sendSuccess(res, {
    message: 'Project request accepted — communication & phases unlocked',
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const updateProjectTerms = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { projectId } = req.params;
  const result = await ProjectModel.updateTerms(projectId, req.user.id, req.body);

  if (result.status === 'not_found') {
    throw new AppError('Project request not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the assigned freelancer can update terms.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_accepted') {
    throw new AppError('Accept this request before editing terms.', 400, 'NOT_ACCEPTED');
  }
  if (result.status === 'completed') {
    throw new AppError('Completed projects cannot be modified.', 409, 'PROJECT_COMPLETED');
  }
  if (result.status === 'invalid_phases') {
    throw new AppError(
      `Phases cannot be lower than already completed phases (${result.minPhases}).`,
      400,
      'INVALID_PHASES'
    );
  }
  if (result.status === 'advance_already_paid') {
    throw new AppError(
      'Advance payment is already paid and cannot be turned off.',
      409,
      'ADVANCE_ALREADY_PAID'
    );
  }

  emitProjectUpdated(result.row);

  sendSuccess(res, {
    message: 'Updated project cost & phases',
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const completeProjectPhase = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const result = await ProjectModel.completeNextPhase(req.params.projectId, req.user.id);

  if (result.status === 'not_found') {
    throw new AppError('Project request not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the assigned freelancer can complete phases.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_accepted') {
    throw new AppError('Accept this request before completing phases.', 400, 'NOT_ACCEPTED');
  }
  if (result.status === 'completed') {
    throw new AppError('This project is already completed.', 409, 'PROJECT_COMPLETED');
  }
  if (result.status === 'all_done') {
    throw new AppError('All project phases are already completed.', 409, 'ALL_PHASES_DONE');
  }

  emitProjectUpdated(result.row);

  sendSuccess(res, {
    message: 'Project milestone updated',
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const createProjectZipUploadUrl = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row, isFreelancer } = await loadAuthorizedProject(
    req.params.projectId,
    req.user.id,
    { requireAccepted: true }
  );
  if (!isFreelancer) {
    throw new AppError(
      'Only the assigned freelancer can upload project deliverables.',
      403,
      'FORBIDDEN'
    );
  }

  const upload = await createSignedProjectZipUploadUrl({
    userId: req.user.id,
    projectId: row.id,
    fileName: req.body.fileName,
    sizeBytes: req.body.sizeBytes,
  });

  sendSuccess(res, {
    message: 'Upload URL ready',
    data: upload,
  });
});

export const attachProjectZip = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { projectId } = req.params;
  const { storagePath, fileName, sizeBytes } = req.body;

  const expectedPrefix = `project-zips/${projectId}/${req.user.id}/`;
  if (!storagePath.startsWith(expectedPrefix) || storagePath.includes('..')) {
    throw new AppError('Invalid ZIP storage path for this project.', 403, 'INVALID_ZIP_PATH');
  }

  const verifiedSizeBytes = await verifyPrivateProjectZipSize(storagePath);

  const result = await ProjectModel.attachDeliverableZip(projectId, req.user.id, {
    storagePath,
    fileName,
    sizeBytes: verifiedSizeBytes || sizeBytes,
  });

  if (result.status === 'not_found') {
    throw new AppError('Project not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the assigned freelancer can attach deliverables.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_accepted') {
    throw new AppError('Accept this request before uploading a ZIP.', 400, 'NOT_ACCEPTED');
  }

  if (result.oldStoragePath && result.oldStoragePath !== storagePath) {
    deletePrivateStorageObject(result.oldStoragePath).catch(() => {});
  }

  emitProjectUpdated(result.row);

  sendSuccess(res, {
    message: `Deliverable attached: ${fileName}`,
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const downloadProjectZip = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row, isStudent, isFreelancer } = await loadAuthorizedProject(
    req.params.projectId,
    req.user.id
  );

  // Payment remains static until Razorpay verification is wired — never unlock unpaid ZIPs for clients
  if (isStudent && !row.final_paid) {
    throw new AppError(
      'Final payment verification is required before downloading this project ZIP.',
      403,
      'PAYMENT_REQUIRED'
    );
  }
  if (
    !row.zip_storage_path ||
    !row.zip_storage_path.startsWith(`project-zips/${row.id}/`)
  ) {
    throw new AppError('No deliverable ZIP has been uploaded yet.', 404, 'ZIP_NOT_UPLOADED');
  }

  const signed = await createSignedProductZipDownloadUrl({
    storagePath: row.zip_storage_path,
    fileName: row.zip_file_name || `${row.project_code.toLowerCase()}.zip`,
    expiresIn: 600,
  });

  if (isStudent && !isFreelancer) {
    await ProjectModel.markZipDownloaded(row.id, req.user.id);
    const updated = await ProjectModel.findRawById(row.id);
    if (updated) emitProjectUpdated(updated);
  }

  sendSuccess(res, {
    message: 'Download link generated',
    data: signed,
  });
});

export const completeProjectWithoutPayment = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  // TEMPORARY: Bypasses Razorpay checkout so end-to-end ZIP delivery can be tested.
  // Replace with Razorpay order + HMAC signature verification before accepting real payments.
  const result = await ProjectModel.completeWithoutPayment(
    req.params.projectId,
    req.user.id
  );

  if (result.status === 'not_found') {
    throw new AppError('Project request not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the requesting student can complete this project.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_accepted') {
    throw new AppError('Project request has not been accepted yet.', 400, 'NOT_ACCEPTED');
  }
  if (result.status === 'already_completed') {
    throw new AppError('This project is already completed.', 409, 'PROJECT_COMPLETED');
  }
  if (result.status === 'phases_incomplete') {
    throw new AppError(
      'All project phases must be completed before unlocking the final ZIP.',
      400,
      'PHASES_INCOMPLETE'
    );
  }
  if (result.status === 'zip_missing') {
    throw new AppError(
      'Waiting for the freelancer to upload the final deliverable ZIP archive.',
      400,
      'ZIP_NOT_UPLOADED'
    );
  }

  emitProjectUpdated(result.row);

  sendSuccess(res, {
    message: 'Project completed (payment bypassed for now) — ZIP download unlocked!',
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const deleteStudentProjectChat = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const result = await ProjectModel.markStudentDeletedChat(req.params.projectId, req.user.id);
  if (result.status === 'not_found') {
    throw new AppError('Project conversation not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('Only the requesting student can remove this chat.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_ready') {
    throw new AppError(
      'Please download the completed project ZIP before deleting this chat.',
      400,
      'DOWNLOAD_REQUIRED'
    );
  }

  sendSuccess(res, {
    message: 'Chat deleted — project saved in My Projects',
    data: { projectId: req.params.projectId },
  });
});

export const terminateProjectChat = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const result = await ProjectModel.terminateChat(req.params.projectId, req.user.id);

  if (result.status === 'not_found') {
    throw new AppError('Project conversation not found.', 404, 'PROJECT_NOT_FOUND');
  }
  if (result.status === 'forbidden') {
    throw new AppError('You do not have access to terminate this chat.', 403, 'FORBIDDEN');
  }
  if (result.status === 'not_completed') {
    throw new AppError(
      'Chat can only be terminated after the project is completed successfully.',
      403,
      'PROJECT_NOT_COMPLETED'
    );
  }
  if (result.status === 'already_terminated') {
    throw new AppError('This chat has already been terminated.', 409, 'CHAT_ALREADY_TERMINATED');
  }

  if (result.pathsToDelete?.length > 0) {
    deletePrivateStorageObjects(result.pathsToDelete).catch(() => {});
  }

  emitChatTerminated(result.row);

  sendSuccess(res, {
    message: 'Chat terminated and private chat files cleaned up.',
    data: {
      project: mapProjectForViewer(result.row, {
        viewerUserId: req.user.id,
        isUserOnlineFn: isUserOnline,
      }),
    },
  });
});

export const listProjectMessages = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row } = await loadAuthorizedProject(req.params.projectId, req.user.id, {
    requireAccepted: true,
  });

  const { messages, hasMore, nextBefore } = await ProjectModel.listMessages(row.id, {
    limit: req.query.limit,
    before: req.query.before,
  });

  // Batch-sign private chat attachment URLs for authorized participants (skip expired/deleted images)
  const nowMs = Date.now();
  const hydrated = await Promise.all(
    messages.map(async (msg) => {
      const isExpired = Boolean(
        msg.attachment_deleted_at ||
          (msg.attachment_kind === 'image' &&
            msg.attachment_expires_at &&
            new Date(msg.attachment_expires_at).getTime() <= nowMs)
      );
      let signedUrl = '';
      if (msg.attachment_storage_path && !isExpired) {
        signedUrl = await createSignedChatAttachmentUrl({
          storagePath: msg.attachment_storage_path,
          fileName: msg.attachment_name,
          expiresIn: 900,
          download: msg.attachment_kind === 'file',
        });
      }
      return mapMessageRow(msg, { viewerUserId: req.user.id, signedUrl });
    })
  );

  sendSuccess(res, {
    message: 'Messages loaded',
    data: {
      messages: hydrated,
      hasMore,
      nextBefore,
    },
  });
});

export const sendProjectMessageRest = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { message } = await persistAndBroadcastMessage({
    userId: req.user.id,
    projectId: req.params.projectId,
    text: req.body.text,
    attachment: req.body.attachment || null,
  });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Message sent',
    data: {
      message: {
        ...message,
        sender: 'me',
      },
    },
  });
});

export const uploadProjectChatImage = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row } = await loadAuthorizedProject(req.params.projectId, req.user.id, {
    requireAccepted: true,
  });
  if (row.chat_terminated) {
    throw new AppError(
      'This chat has been terminated after project completion.',
      403,
      'CHAT_TERMINATED'
    );
  }

  const uploaded = await uploadChatImage({
    userId: req.user.id,
    projectId: row.id,
    dataUrl: req.body.dataUrl,
    fileName: req.body.fileName,
  });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Image uploaded',
    data: { attachment: uploaded },
  });
});

export const createProjectChatFileUploadUrl = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row } = await loadAuthorizedProject(req.params.projectId, req.user.id, {
    requireAccepted: true,
  });
  if (row.chat_terminated) {
    throw new AppError(
      'This chat has been terminated after project completion.',
      403,
      'CHAT_TERMINATED'
    );
  }

  const upload = await createSignedChatFileUploadUrl({
    userId: req.user.id,
    projectId: row.id,
    fileName: req.body.fileName,
    sizeBytes: req.body.sizeBytes,
  });

  sendSuccess(res, {
    message: 'File upload URL ready',
    data: upload,
  });
});

export const getProjectChatAttachmentUrl = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row } = await loadAuthorizedProject(req.params.projectId, req.user.id, {
    requireAccepted: true,
  });

  const { storagePath, download } = req.query;
  if (!storagePath.startsWith(`chat/${row.id}/`)) {
    throw new AppError('Attachment does not belong to this project.', 403, 'FORBIDDEN');
  }

  const record = await ProjectModel.findMessageAttachment(row.id, storagePath);
  if (!record) {
    throw new AppError('Attachment not found in this conversation.', 404, 'ATTACHMENT_NOT_FOUND');
  }
  const isExpired = Boolean(
    record.attachment_deleted_at ||
      (record.attachment_kind === 'image' &&
        record.attachment_expires_at &&
        new Date(record.attachment_expires_at).getTime() <= Date.now())
  );
  if (isExpired) {
    throw new AppError(
      'This image was automatically deleted after 48 hours.',
      410,
      'ATTACHMENT_EXPIRED'
    );
  }

  const url = await createSignedChatAttachmentUrl({
    storagePath: record.attachment_storage_path,
    fileName: record.attachment_name,
    expiresIn: 600,
    download: download === '1' || record.attachment_kind === 'file',
  });

  if (!url) {
    throw new AppError('Could not generate attachment link right now.', 502, 'STORAGE_SIGN_FAILED');
  }

  sendSuccess(res, {
    message: 'Attachment URL generated',
    data: { url, fileName: record.attachment_name },
  });
});

export const markProjectMessagesRead = asyncHandler(async (req, res) => {
  assertNotAmbassador(req.user);
  const { row, isStudent } = await loadAuthorizedProject(
    req.params.projectId,
    req.user.id,
    { requireAccepted: true }
  );

  const { count, readAt } = await ProjectModel.markMessagesRead(row.id, req.user.id);
  if (count > 0) {
    const peerUserId = isStudent ? row.freelancer_user_id : row.student_id;
    emitReadReceipt(row.id, { readByUserId: req.user.id, readAt, count }, peerUserId);
  }

  sendSuccess(res, {
    message: 'Messages marked read',
    data: { count, readAt },
  });
});
