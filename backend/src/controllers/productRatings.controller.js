import { ProductRatingModel } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getMyProductRatings = asyncHandler(async (req, res) => {
  const ratings = await ProductRatingModel.listByUser(req.user.id);
  sendSuccess(res, {
    message: 'Your product ratings loaded',
    data: { ratings },
  });
});

export const getProductRatings = asyncHandler(async (req, res) => {
  const result = await ProductRatingModel.listByProduct(req.params.productId, 30);
  sendSuccess(res, {
    message: 'Product ratings loaded',
    data: result,
  });
});

export const submitProductRating = asyncHandler(async (req, res) => {
  try {
    const submitted = await ProductRatingModel.create({
      productId: req.params.productId,
      userId: req.user.id,
      rating: req.body.rating,
      reviewText: req.body.reviewText,
    });
    const summary = await ProductRatingModel.listByProduct(req.params.productId, 30);

    sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you! Your product rating has been saved.',
      data: {
        submitted,
        avgRating: summary.avgRating,
        ratingCount: summary.ratingCount,
      },
    });
  } catch (err) {
    if (err?.code === '23505') {
      throw new AppError('You have already rated.', 409, 'ALREADY_RATED');
    }
    throw err;
  }
});
