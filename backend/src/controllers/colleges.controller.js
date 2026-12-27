import { searchColleges } from '../services/college.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const searchCollegesHandler = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 120);
  const result = await searchColleges(q);
  sendSuccess(res, {
    message: 'Colleges loaded',
    data: result,
  });
});
