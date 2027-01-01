import { Router } from 'express';
import {
  acceptProjectRequest,
  attachProjectZip,
  completeProjectPhase,
  completeProjectWithoutPayment,
  createProjectChatFileUploadUrl,
  createProjectRequest,
  createProjectZipUploadUrl,
  deleteStudentProjectChat,
  downloadProjectZip,
  getProjectById,
  getProjectChatAttachmentUrl,
  listMyProjects,
  listProjectMessages,
  markProjectMessagesRead,
  sendProjectMessageRest,
  terminateProjectChat,
  updateProjectTerms,
  uploadProjectChatImage,
} from '../controllers/projects.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { writeLimiter } from '../middlewares/rateLimit.middleware.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  acceptProjectRequestSchema,
  attachProjectZipSchema,
  chatAttachmentUrlQuerySchema,
  createProjectRequestSchema,
  listMessagesQuerySchema,
  listProjectsQuerySchema,
  projectIdParamsSchema,
  sendMessageRouteSchema,
  signChatFileSchema,
  signProjectZipSchema,
  updateProjectTermsSchema,
  uploadChatImageSchema,
} from '../validators/project.validator.js';

const router = Router();

// Every project & chat route requires a valid authenticated session
router.use(authenticate);

// Project requests & lifecycle (up to payment — payment stays static until Razorpay phase)
router.get('/', validate(listProjectsQuerySchema), listMyProjects);
router.post('/', writeLimiter, validate(createProjectRequestSchema), createProjectRequest);
router.get('/:projectId', validate(projectIdParamsSchema), getProjectById);
router.post(
  '/:projectId/accept',
  writeLimiter,
  validate(acceptProjectRequestSchema),
  acceptProjectRequest
);
router.patch(
  '/:projectId/terms',
  writeLimiter,
  validate(updateProjectTermsSchema),
  updateProjectTerms
);
router.post(
  '/:projectId/phases/complete',
  writeLimiter,
  validate(projectIdParamsSchema),
  completeProjectPhase
);
// TEMPORARY: bypasses payment checkout so real ZIP delivery flow can be tested
router.post(
  '/:projectId/complete-bypass',
  writeLimiter,
  validate(projectIdParamsSchema),
  completeProjectWithoutPayment
);

// Deliverable ZIP upload (freelancer) & guarded download (requires final_paid for students)
router.post(
  '/:projectId/zip/sign-upload',
  writeLimiter,
  validate(signProjectZipSchema),
  createProjectZipUploadUrl
);
router.patch(
  '/:projectId/zip',
  writeLimiter,
  validate(attachProjectZipSchema),
  attachProjectZip
);
router.get(
  '/:projectId/zip/download',
  writeLimiter,
  validate(projectIdParamsSchema),
  downloadProjectZip
);

// Thread cleanup after final delivery & ZIP download
router.delete(
  '/:projectId/chat',
  writeLimiter,
  validate(projectIdParamsSchema),
  deleteStudentProjectChat
);
router.post(
  '/:projectId/chat/terminate',
  writeLimiter,
  validate(projectIdParamsSchema),
  terminateProjectChat
);

// Persistent chat history, REST fallback send, attachments & read receipts
router.get(
  '/:projectId/messages',
  validate(listMessagesQuerySchema),
  listProjectMessages
);
router.post(
  '/:projectId/messages',
  writeLimiter,
  validate(sendMessageRouteSchema),
  sendProjectMessageRest
);
router.post(
  '/:projectId/chat/image',
  writeLimiter,
  validate(uploadChatImageSchema),
  uploadProjectChatImage
);
router.post(
  '/:projectId/chat/file-upload-url',
  writeLimiter,
  validate(signChatFileSchema),
  createProjectChatFileUploadUrl
);
router.get(
  '/:projectId/chat/attachment-url',
  validate(chatAttachmentUrlQuerySchema),
  getProjectChatAttachmentUrl
);
router.post(
  '/:projectId/read',
  writeLimiter,
  validate(projectIdParamsSchema),
  markProjectMessagesRead
);

export default router;
