/**
 * API Response Helper Middleware
 * Standardizes all API responses to use format: { success: boolean, data: {...}, message?: string }
 */

export const sendSuccess = (res, data = null, message = "Success", statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data: data !== null ? data : {},
  });
};

export const sendError = (res, message = "An error occurred", statusCode = 400, errors = null) => {
  const response = {
    success: false,
    message,
  };
  if (errors) {
    response.errors = errors;
  }
  return res.status(statusCode).json(response);
};

/**
 * Response wrapper middleware - wraps res.json to auto-format responses
 * IMPORTANT: preserves the HTTP status code set via res.status(...)
 */
export const responseWrapper = (req, res, next) => {
  const originalJson = res.json.bind(res);
  const originalStatus = res.status.bind(res);

  let currentStatus = 200;
  res.status = (code) => {
    currentStatus = code;
    originalStatus(code);
    return res;
  };

  res.json = (body) => {
    if (body && typeof body === "object" && "success" in body) {
      return originalJson(body);
    }

    const statusCode = res.statusCode || currentStatus || 200;
    const isError = statusCode >= 400;

    const wrapped = {
      success: !isError,
      data: body,
    };

    if (isError) {
      wrapped.message = (body && body.message) || "An error occurred";
      if (body && body.errors) {
        wrapped.errors = body.errors;
      }
    } else if (body && typeof body === "object" && body.message) {
      wrapped.message = body.message;
    }

    return originalJson(wrapped);
  };

  next();
};
