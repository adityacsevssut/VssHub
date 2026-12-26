import AppError from '../utils/AppError.js';

/**
 * Validates req.body, req.query, and/or req.params with Zod schemas and replaces them
 * with parsed, sanitized values.
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    const errors = [];

    for (const target of ['params', 'query', 'body']) {
      const schema = schemas[target];
      if (!schema) continue;

      const parsed = schema.safeParse(req[target]);
      if (!parsed.success) {
        parsed.error.issues.forEach((issue) => {
          errors.push({
            location: target,
            field: issue.path.join('.'),
            message: issue.message,
          });
        });
      } else {
        req[target] = parsed.data;
      }
    }

    if (errors.length > 0) {
      return next(
        new AppError('Validation failed', 400, 'VALIDATION_ERROR', errors)
      );
    }
    return next();
  };
}
