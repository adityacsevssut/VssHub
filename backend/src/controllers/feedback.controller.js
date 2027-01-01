import { StudentFeedbackModel } from '../models/index.js';
import {
  CACHE_TTL,
  cacheGetOrSet,
  cacheInvalidatePrefix,
} from '../services/cache.service.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFeedback = asyncHandler(async (_req, res) => {
  const { value: feedback, status } = await cacheGetOrSet(
    'feedback:public',
    CACHE_TTL.FEEDBACK,
    () => StudentFeedbackModel.listPublic(30)
  );
  res.set('X-Cache', status);
  sendSuccess(res, {
    message: 'Student feedback loaded',
    data: { feedback },
  });
});

export const listDevFeedback = asyncHandler(async (_req, res) => {
  const result = await StudentFeedbackModel.listAllForDev(200);
  sendSuccess(res, {
    message: 'User feedback loaded',
    data: result,
  });
});

export const getMyFeedback = asyncHandler(async (req, res) => {
  const feedback = await StudentFeedbackModel.findByUserId(req.user.id);
  sendSuccess(res, {
    message: feedback ? 'Your feedback loaded' : 'No feedback submitted yet',
    data: { feedback },
  });
});

export const createFeedback = asyncHandler(async (req, res) => {
  const existing = await StudentFeedbackModel.findByUserId(req.user.id);
  if (existing) {
    // Allow adding feedback text ONCE if user previously submitted a rating-only vote,
    // while keeping their original star rating permanently locked.
    if (!existing.quote && req.body.message) {
      const updated = await StudentFeedbackModel.addMessageOnly({
        userId: req.user.id,
        message: req.body.message,
      });
      if (updated) {
        await Promise.all([
          cacheInvalidatePrefix('feedback:'),
          cacheInvalidatePrefix('stats:'),
        ]);
        return sendSuccess(res, {
          statusCode: 200,
          message: 'Thank you for sharing your feedback!',
          data: { feedback: updated },
        });
      }
    }
    throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
  }

  try {
    const entry = await StudentFeedbackModel.create({
      userId: req.user.id,
      rating: req.body.rating,
      message: req.body.message || null,
    });
    await Promise.all([
      cacheInvalidatePrefix('feedback:'),
      cacheInvalidatePrefix('stats:'),
    ]);

    sendSuccess(res, {
      statusCode: 201,
      message: req.body.message
        ? 'Thank you for sharing your feedback!'
        : 'Thank you for rating Fyvora!',
      data: { feedback: entry },
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
    }
    throw err;
  }
});
