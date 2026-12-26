export function sendSuccess(
  res,
  { statusCode = 200, message = 'OK', data = null } = {}
) {
  const payload = {
    success: true,
    message,
    data,
    requestId: res.req?.id || undefined,
  };
  return res.status(statusCode).json(payload);
}
