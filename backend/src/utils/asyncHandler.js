/**
 * Wraps async route handlers/middlewares so rejected promises route to errorMiddleware.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
