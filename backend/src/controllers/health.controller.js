import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getLivenessStatus, getReadinessStatus } from '../services/health.service.js';

export const getLiveness = (_req, res) => {
  sendSuccess(res, {
    statusCode: 200,
    message: 'Service is running',
    data: getLivenessStatus(),
  });
};

export const getReadiness = asyncHandler(async (_req, res) => {
  const { httpStatus, payload } = await getReadinessStatus();
  res.status(httpStatus).json({
    success: httpStatus === 200,
    message:
      payload.database.status === 'connected'
        ? 'API and PostgreSQL are healthy'
        : payload.database.status === 'not_configured'
          ? 'API is running; DATABASE_URL is not configured yet'
          : 'PostgreSQL connection unavailable',
    data: payload,
    requestId: res.req?.id || undefined,
  });
});
