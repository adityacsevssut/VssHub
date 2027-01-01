import { z } from 'zod';

const uuidSchema = z.string().uuid('Invalid identifier format');

// Strips unsafe ASCII control chars while preserving newlines & tabs in plain-text messages
export function sanitizePlainText(input) {
  return String(input ?? '')
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

const cleanTextField = (min, max, label) =>
  z
    .string()
    .transform((v) => sanitizePlainText(v))
    .pipe(
      z
        .string()
        .min(min, `${label} must be at least ${min} characters`)
        .max(max, `${label} must be at most ${max} characters`)
    );

export const projectIdParamsSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
};

export const listProjectsQuerySchema = {
  query: z.object({
    view: z.enum(['active', 'all']).optional().default('all'),
  }),
};

export const createProjectRequestSchema = {
  body: z.object({
    freelancerId: uuidSchema,
    projectTitle: cleanTextField(2, 160, 'Project title').optional(),
    requirement: z
      .string()
      .optional()
      .default('')
      .transform((v) => sanitizePlainText(v))
      .pipe(z.string().max(2000, 'Requirement must be at most 2000 characters')),
  }),
};

export const acceptProjectRequestSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z.object({
    totalPrice: z.coerce
      .number()
      .finite()
      .int('Project cost must be a whole number')
      .min(1, 'Project cost must be at least ₹1')
      .max(1000000, 'Project cost cannot exceed ₹10,00,000'),
    totalPhases: z.coerce
      .number()
      .finite()
      .int()
      .min(1, 'Minimum 1 phase required')
      .max(5, 'Maximum 5 phases allowed'),
    advanceEnabled: z.boolean().optional().default(false),
  }),
};

export const updateProjectTermsSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z
    .object({
      totalPrice: z.coerce
        .number()
        .finite()
        .int('Project cost must be a whole number')
        .min(1, 'Project cost must be at least ₹1')
        .max(1000000, 'Project cost cannot exceed ₹10,00,000')
        .optional(),
      totalPhases: z.coerce
        .number()
        .finite()
        .int()
        .min(1, 'Minimum 1 phase required')
        .max(5, 'Maximum 5 phases allowed')
        .optional(),
      advanceEnabled: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.totalPrice !== undefined ||
        data.totalPhases !== undefined ||
        data.advanceEnabled !== undefined,
      { message: 'Provide at least one field to update' }
    ),
};

export const listMessagesQuerySchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).optional().default(40),
    before: z
      .string()
      .datetime({ offset: true, message: 'Invalid cursor timestamp' })
      .optional(),
  }),
};

const attachmentMimeAllowlist = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'application/zip',
  'application/vnd.rar',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
  'application/json',
  'application/octet-stream',
]);

export const chatAttachmentSchema = z.object({
  kind: z.enum(['image', 'file']),
  name: cleanTextField(1, 180, 'Attachment name'),
  sizeBytes: z.coerce
    .number()
    .int()
    .min(1)
    .max(500 * 1024, 'Chat file must be 500 KB or smaller.'),
  mimeType: z
    .string()
    .trim()
    .max(120)
    .refine((m) => attachmentMimeAllowlist.has(m.toLowerCase()), 'Unsupported attachment MIME type'),
  storagePath: z
    .string()
    .trim()
    .min(10)
    .max(300)
    .refine(
      (p) => p.startsWith('chat/') && !p.includes('..') && !p.includes('\\'),
      'Invalid attachment storage path'
    ),
});

export const sendMessagePayloadSchema = z
  .object({
    projectId: uuidSchema,
    text: z
      .string()
      .optional()
      .default('')
      .transform((v) => sanitizePlainText(v))
      .pipe(z.string().max(2000, 'Message cannot exceed 2000 characters')),
    attachment: chatAttachmentSchema.nullable().optional(),
    clientTempId: z.string().trim().max(80).optional(),
  })
  .refine(
    (data) => Boolean((data.text && data.text.length > 0) || data.attachment),
    { message: 'Message text or attachment is required' }
  );

export const sendMessageRouteSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z
    .object({
      text: z
        .string()
        .optional()
        .default('')
        .transform((v) => sanitizePlainText(v))
        .pipe(z.string().max(2000, 'Message cannot exceed 2000 characters')),
      attachment: chatAttachmentSchema.nullable().optional(),
    })
    .refine(
      (data) => Boolean((data.text && data.text.length > 0) || data.attachment),
      { message: 'Message text or attachment is required' }
    ),
};

export const uploadChatImageSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z.object({
    dataUrl: z
      .string()
      .min(32, 'Invalid image payload')
      .max(278000, 'Image must be smaller than 200 KB after compression.'),
    fileName: z.string().trim().max(140).optional(),
  }),
};

export const signChatFileSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z.object({
    fileName: cleanTextField(1, 160, 'File name'),
    sizeBytes: z.coerce
      .number()
      .int()
      .min(1)
      .max(500 * 1024, 'Chat file must be 500 KB or smaller.'),
  }),
};

export const chatAttachmentUrlQuerySchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  query: z.object({
    storagePath: z
      .string()
      .trim()
      .min(10)
      .max(300)
      .refine((p) => p.startsWith('chat/') && !p.includes('..'), 'Invalid storage path'),
    download: z.enum(['0', '1']).optional().default('0'),
  }),
};

export const signProjectZipSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z.object({
    fileName: cleanTextField(1, 160, 'ZIP file name'),
    sizeBytes: z.coerce.number().int().min(1).max(25 * 1024 * 1024),
  }),
};

export const attachProjectZipSchema = {
  params: z.object({
    projectId: uuidSchema,
  }),
  body: z.object({
    storagePath: z
      .string()
      .trim()
      .min(12)
      .max(300)
      .refine((p) => p.startsWith('project-zips/') && !p.includes('..'), 'Invalid ZIP storage path'),
    fileName: cleanTextField(1, 160, 'ZIP file name'),
    sizeBytes: z.coerce.number().int().min(1).max(25 * 1024 * 1024),
  }),
};

// Socket.io event payload schemas
export const socketThreadJoinSchema = z.object({
  projectId: uuidSchema,
});

export const socketTypingSchema = z.object({
  projectId: uuidSchema,
  isTyping: z.boolean(),
});

export const socketPresenceQuerySchema = z.object({
  userIds: z.array(uuidSchema).max(25),
});
