import { FreelancerModel, UserModel } from '../models/index.js';
import { serializeFreelancer } from '../models/freelancer.model.js';
import {
  deleteFreelancerAvatarObject,
  uploadFreelancerAvatar,
  uploadFreelancerThumbnail,
} from '../services/storage.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFreelancers = asyncHandler(async (req, res) => {
  const rows = await FreelancerModel.listActive({
    category: req.query.category || null,
  });
  const viewerId = req.user?.id || null;
  sendSuccess(res, {
    message: 'Freelancers loaded',
    data: {
      freelancers: rows.map((r) => serializeFreelancer(r, { viewerUserId: viewerId })),
    },
  });
});

export const getFreelancerById = asyncHandler(async (req, res) => {
  const row = await FreelancerModel.findById(req.params.freelancerId);
  if (!row) {
    throw new AppError('Freelancer profile not found.', 404, 'FREELANCER_NOT_FOUND');
  }
  const viewerId = req.user?.id || null;
  sendSuccess(res, {
    message: 'Freelancer loaded',
    data: {
      freelancer: serializeFreelancer(row, { viewerUserId: viewerId }),
    },
  });
});

export const listPublicReviews = asyncHandler(async (_req, res) => {
  const reviews = await FreelancerModel.listPublicReviews(20);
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

    sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you! Your rating has been saved.',
      data: result,
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError(
        'You have already rated this freelancer for this completed project.',
        409,
        'ALREADY_RATED'
      );
    }
    throw err;
  }
});

export const getMyFreelancerProfile = asyncHandler(async (req, res) => {
  const row = await FreelancerModel.findByUserId(req.user.id);
  sendSuccess(res, {
    message: row ? 'Freelancer profile loaded' : 'No freelancer profile yet',
    data: {
      profile: row
        ? serializeFreelancer(row, { includePrivate: true, viewerUserId: req.user.id })
        : null,
    },
  });
});

export const upsertMyFreelancerProfile = asyncHandler(async (req, res) => {
  const user = await UserModel.findById(req.user.id);
  if (!user || !user.student_completed) {
    throw new AppError(
      'Please save Basic Student Information before registering as a freelancer.',
      400,
      'STUDENT_INFO_REQUIRED'
    );
  }

  const saved = await FreelancerModel.upsertProfile(req.user.id, req.body);
  sendSuccess(res, {
    message: 'Freelancer profile saved',
    data: {
      profile: serializeFreelancer(saved, { includePrivate: true, viewerUserId: req.user.id }),
      role: user.role === 'admin' ? 'admin' : 'freelancer',
    },
  });
});

export const uploadMyAvatar = asyncHandler(async (req, res) => {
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
  }
  sendSuccess(res, {
    message: 'Profile picture removed',
    data: { avatarUrl: '' },
  });
});

export const uploadMyThumbnail = asyncHandler(async (req, res) => {
  const existing = await FreelancerModel.findByUserId(req.user.id);
  const uploaded = await uploadFreelancerThumbnail({
    userId: req.user.id,
    dataUrl: req.body.dataUrl,
  });

  if (existing) {
    await FreelancerModel.updateThumbnail(req.user.id, {
      thumbnailUrl: uploaded.thumbnailUrl,
      storagePath: uploaded.storagePath,
    });
    if (existing.thumbnail_storage_path) {
      deleteFreelancerAvatarObject(existing.thumbnail_storage_path);
    }
  }

  sendSuccess(res, {
    message: 'Service thumbnail uploaded',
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
