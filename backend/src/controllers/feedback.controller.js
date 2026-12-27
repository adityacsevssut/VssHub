import { StudentFeedbackModel } from '../models/index.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listFeedback = asyncHandler(async (_req, res) => {
  const feedback = await StudentFeedbackModel.listPublic(30);
  sendSuccess(res, {
    message: 'Student feedback loaded',
    data: { feedback },
  });
});

export const createFeedback = asyncHandler(async (req, res) => {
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
});
