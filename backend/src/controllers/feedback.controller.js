import { StudentFeedbackModel } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFeedback = asyncHandler(async (_req, res) => {
  const feedback = await StudentFeedbackModel.listPublic(30);
  sendSuccess(res, {
    message: 'Student feedback loaded',
    data: { feedback },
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
    throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
  }

  try {
    const entry = await StudentFeedbackModel.create({
      userId: req.user.id,
      rating: req.body.rating,
      message: req.body.message,
    });

    sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you for sharing your feedback!',
      data: { feedback: entry },
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
    }
    throw err;
  }
});
