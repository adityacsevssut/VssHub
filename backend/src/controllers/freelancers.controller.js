import { FreelancerModel, UserModel } from '../models/index.js';
import { serializeFreelancer } from '../models/freelancer.model.js';
import {
  CACHE_TTL,
  cacheGetOrSet,
  cacheInvalidatePrefix,
} from '../services/cache.service.js';
import {
  createSignedStudentIdViewUrl,
  deleteFreelancerAvatarObject,
  deletePrivateStudentIdObject,
  uploadFreelancerAvatar,
  uploadFreelancerThumbnail,
  uploadPrivateStudentId,
} from '../services/storage.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFreelancers = asyncHandler(async (req, res) => {
  const category = req.query.category || null;
  const limit = req.query.limit ?? 10;
  const offset = req.query.offset ?? 0;
  const cacheKey = `freelancers:list:${category || 'all'}:${limit}:${offset}`;

  const { value: cached, status } = await cacheGetOrSet(
    cacheKey,
    CACHE_TTL.FREELANCERS_LIST,
    async () => {
      const { rows, total, counts, limit: safeLimit, offset: safeOffset } =
        await FreelancerModel.listActive({ category, limit, offset });
      return {
        rows,
        counts,
        pagination: {
          total,
          limit: safeLimit,
          offset: safeOffset,
          hasMore: safeOffset + rows.length < total,
        },
      };
    }
  );

  const viewerId = req.user?.id || null;
  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Freelancers loaded',
    data: {
      freelancers: cached.rows.map((r) =>
        serializeFreelancer(r, { viewerUserId: viewerId })
      ),
      counts: cached.counts,
      pagination: cached.pagination,
    },
  });
});

export const getFreelancerById = asyncHandler(async (req, res) => {
  const freelancerId = req.params.freelancerId;
  const { value: row, status } = await cacheGetOrSet(
    `freelancers:item:${freelancerId}`,
    CACHE_TTL.FREELANCER_DETAIL,
    async () => (await FreelancerModel.findById(freelancerId)) || null
  );
  if (!row) {
    throw new AppError('Freelancer profile not found.', 404, 'FREELANCER_NOT_FOUND');
  }
  const viewerId = req.user?.id || null;
  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Freelancer loaded',
    data: {
      freelancer: serializeFreelancer(row, { viewerUserId: viewerId }),
    },
  });
});

export const listPublicReviews = asyncHandler(async (_req, res) => {
  const { value: reviews, status } = await cacheGetOrSet(
    'freelancers:reviews',
    CACHE_TTL.REVIEWS,
    () => FreelancerModel.listPublicReviews(20)
  );
  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Reviews loaded',
    data: { reviews },
  });
});

export const getMyRatings = asyncHandler(async (req, res) => {
  const ratings = await FreelancerModel.listMyRatings(req.user.id);
  sendSuccess(res, {
    message: 'Your ratings loaded',
    data: { ratings },
  });
});

export const submitFreelancerRating = asyncHandler(async (req, res) => {
  if (req.user.role === 'freelancer') {
    throw new AppError(
      'Only student client accounts can rate freelancers.',
      403,
      'FREELANCER_CANNOT_RATE'
    );
  }

  const freelancer = await FreelancerModel.findById(req.params.freelancerId);
  if (!freelancer) {
    throw new AppError('Freelancer profile not found.', 404, 'FREELANCER_NOT_FOUND');
  }

  if (freelancer.user_id === req.user.id) {
    throw new AppError('You cannot rate your own profile.', 403, 'CANNOT_RATE_SELF');
  }

  // Note: Server-side project_requests.final_paid ownership verification will be added when Phase 5 migrates requests into PostgreSQL.
  try {
    const result = await FreelancerModel.submitRating({
      freelancerId: req.params.freelancerId,
      reviewerUserId: req.user.id,
      projectRef: req.body.projectRef,
      rating: req.body.rating,
      reviewText: req.body.reviewText,
    });
    await cacheInvalidatePrefix('freelancers:');

    sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you! Your rating has been saved.',
      data: result,
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
    }
    throw err;
  }
});

export const getMyFreelancerProfile = asyncHandler(async (req, res) => {
  const [row, userMeta] = await Promise.all([
    FreelancerModel.findByUserId(req.user.id),
    UserModel.findStudentIdPathById(req.user.id),
  ]);
  const studentIdPreviewUrl = userMeta?.student_id_storage_path
    ? await createSignedStudentIdViewUrl({
        storagePath: userMeta.student_id_storage_path,
        expiresIn: 900,
      })
    : '';
  sendSuccess(res, {
    message: row ? 'Freelancer profile loaded' : 'No freelancer profile yet',
    data: {
      profile: row
        ? serializeFreelancer(row, { includePrivate: true, viewerUserId: req.user.id })
        : null,
      studentId: {
        hasStudentId: Boolean(userMeta?.student_id_storage_path),
        previewUrl: studentIdPreviewUrl,
        uploadedAt: userMeta?.student_id_uploaded_at || null,
        govtIdType: userMeta?.govt_id_type || '',
      },
      isStudent:
        userMeta?.is_student === true
          ? true
          : userMeta?.is_student === false
            ? false
            : null,
    },
  });
});

export const uploadMyStudentId = asyncHandler(async (req, res) => {
  const userMeta = await UserModel.findStudentIdPathById(req.user.id);
  if (!userMeta || !userMeta.student_completed) {
    throw new AppError(
      'Please save your basic account details before uploading your verification ID.',
      403,
      'BASIC_INFO_REQUIRED'
    );
  }

  const isNonStudent = userMeta.is_student === false;
  const resolvedGovtIdType = isNonStudent ? req.body.govtIdType || null : null;
  if (isNonStudent && !resolvedGovtIdType) {
    throw new AppError(
      'Please select your Government ID type (Aadhaar, Voter ID, or Driving Licence) before uploading.',
      400,
      'GOVT_ID_TYPE_REQUIRED'
    );
  }

  const uploaded = await uploadPrivateStudentId({
    userId: req.user.id,
    dataUrl: req.body.dataUrl,
  });

  await UserModel.updateStudentIdPath(req.user.id, uploaded.storagePath, resolvedGovtIdType);
  if (userMeta.student_id_storage_path) {
    deletePrivateStudentIdObject(userMeta.student_id_storage_path);
  }

  sendSuccess(res, {
    message: isNonStudent
      ? `${resolvedGovtIdType} uploaded securely`
      : 'Student ID card uploaded securely',
    data: {
      hasStudentId: true,
      govtIdType: resolvedGovtIdType || '',
      previewUrl: uploaded.signedPreviewUrl,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    },
  });
});

export const removeMyStudentId = asyncHandler(async (req, res) => {
  const existingProfile = await FreelancerModel.findByUserId(req.user.id);
  if (existingProfile) {
    throw new AppError(
      'Active freelancers must keep a verification ID on file. Upload a replacement image instead.',
      409,
      'STUDENT_ID_REQUIRED_FOR_ACTIVE'
    );
  }

  const userMeta = await UserModel.findStudentIdPathById(req.user.id);
  if (userMeta?.student_id_storage_path) {
    await deletePrivateStudentIdObject(userMeta.student_id_storage_path);
  }
  await UserModel.updateStudentIdPath(req.user.id, null, null);

  sendSuccess(res, {
    message: 'Verification ID removed',
    data: { hasStudentId: false, govtIdType: '', previewUrl: '' },
  });
});

export const upsertMyFreelancerProfile = asyncHandler(async (req, res) => {
  const userMeta = await UserModel.findStudentIdPathById(req.user.id);
  if (!userMeta || !userMeta.student_completed) {
    throw new AppError(
      'Please save your basic account details before registering as a freelancer.',
      400,
      'STUDENT_INFO_REQUIRED'
    );
  }
  const isNonStudent = userMeta.is_student === false;
  if (!userMeta.student_id_storage_path) {
    throw new AppError(
      isNonStudent
        ? 'Please upload your Government ID (Aadhaar, Voter ID, or Driving Licence) as Step 1 before registering as a freelancer.'
        : 'Please upload your Student ID card as Step 1 before registering as a freelancer.',
      400,
      'STUDENT_ID_REQUIRED'
    );
  }
  if (isNonStudent && !userMeta.govt_id_type) {
    throw new AppError(
      'Please select and upload your Government ID type (Aadhaar, Voter ID, or Driving Licence).',
      400,
      'GOVT_ID_TYPE_REQUIRED'
    );
  }

  const saved = await FreelancerModel.upsertProfile(req.user.id, req.body);
  await cacheInvalidatePrefix('freelancers:');
  sendSuccess(res, {
    message: 'Freelancer profile saved',
    data: {
      profile: serializeFreelancer(saved, { includePrivate: true, viewerUserId: req.user.id }),
      role: userMeta.role === 'admin' ? 'admin' : 'freelancer',
    },
  });
});

export const uploadMyAvatar = asyncHandler(async (req, res) => {
  const userMeta = await UserModel.findStudentIdPathById(req.user.id);
  if (!userMeta || !userMeta.student_completed) {
    throw new AppError(
      'Please save your basic account details before uploading a profile picture.',
      403,
      'BASIC_INFO_REQUIRED'
    );
  }
  const existing = await FreelancerModel.findByUserId(req.user.id);
  const uploaded = await uploadFreelancerAvatar({
    userId: req.user.id,
    dataUrl: req.body.dataUrl,
  });

  if (existing) {
    await FreelancerModel.updateAvatar(req.user.id, {
      avatarUrl: uploaded.avatarUrl,
      storagePath: uploaded.storagePath,
    });
    if (existing.avatar_storage_path) {
      deleteFreelancerAvatarObject(existing.avatar_storage_path);
    }
    await cacheInvalidatePrefix('freelancers:');
  }

  sendSuccess(res, {
    message: 'Profile picture uploaded',
    data: {
      avatarUrl: uploaded.avatarUrl,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    },
  });
});

export const removeMyAvatar = asyncHandler(async (req, res) => {
  const existing = await FreelancerModel.findByUserId(req.user.id);
  if (existing?.avatar_storage_path) {
    await deleteFreelancerAvatarObject(existing.avatar_storage_path);
  }
  if (existing) {
    await FreelancerModel.updateAvatar(req.user.id, {
      avatarUrl: null,
      storagePath: null,
    });
    await cacheInvalidatePrefix('freelancers:');
  }
  sendSuccess(res, {
    message: 'Profile picture removed',
    data: { avatarUrl: '' },
  });
});

export const uploadMyThumbnail = asyncHandler(async (req, res) => {
  const userMeta = await UserModel.findStudentIdPathById(req.user.id);
  if (!userMeta || !userMeta.student_completed) {
    throw new AppError(
      'Please save your basic account details before uploading a role banner.',
      403,
      'BASIC_INFO_REQUIRED'
    );
  }
  const existing = await FreelancerModel.findByUserId(req.user.id);
  const roleScoped = Boolean(req.body?.roleScoped);
  const uploaded = await uploadFreelancerThumbnail({
    userId: req.user.id,
    dataUrl: req.body.dataUrl,
  });

  // Only overwrite/delete the primary thumbnail slot for legacy single-banner uploads
  if (existing && !roleScoped) {
    await FreelancerModel.updateThumbnail(req.user.id, {
      thumbnailUrl: uploaded.thumbnailUrl,
      storagePath: uploaded.storagePath,
    });
    if (existing.thumbnail_storage_path) {
      deleteFreelancerAvatarObject(existing.thumbnail_storage_path);
    }
    await cacheInvalidatePrefix('freelancers:');
  }

  sendSuccess(res, {
    message: 'Role banner uploaded',
    data: {
      thumbnailUrl: uploaded.thumbnailUrl,
      sizeBytes: uploaded.sizeBytes,
      mimeType: uploaded.mimeType,
    },
  });
});

export const removeMyThumbnail = asyncHandler(async (req, res) => {
  const existing = await FreelancerModel.findByUserId(req.user.id);
  if (existing?.thumbnail_storage_path) {
    await deleteFreelancerAvatarObject(existing.thumbnail_storage_path);
  }
  if (existing) {
    await FreelancerModel.updateThumbnail(req.user.id, {
      thumbnailUrl: null,
      storagePath: null,
    });
    await cacheInvalidatePrefix('freelancers:');
  }
  sendSuccess(res, {
    message: 'Service thumbnail removed',
    data: { thumbnailUrl: '' },
  });
});

export const updateMyResponseTime = asyncHandler(async (req, res) => {
  const updated = await FreelancerModel.updateResponseTime(
    req.user.id,
    req.body.responseTime
  );
  if (!updated) {
    throw new AppError('Freelancer profile not found.', 404, 'PROFILE_NOT_FOUND');
  }
  await cacheInvalidatePrefix('freelancers:');
  sendSuccess(res, {
    message: 'Response time updated',
    data: {
      profile: serializeFreelancer(updated, {
        includePrivate: true,
        viewerUserId: req.user.id,
      }),
    },
  });
});
