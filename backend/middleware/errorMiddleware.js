const isChatRequest = (req) =>
    req.originalUrl.startsWith("/api/conversations") ||
    /^\/api\/documents\/[^/]+\/ask(?:\?|$)/.test(req.originalUrl);
    
const getUpstreamStatus = (error) =>
    error.status || error.statusCode || error.response?.status;

const isTimeoutError = (error) =>
    [
        "ETIMEDOUT",
        "ECONNABORTED",
        "UND_ERR_CONNECT_TIMEOUT",
        "ESOCKETTIMEDOUT"
    ].includes(error.code) ||
    error.name === "AbortError" ||
    error.status === 408;

export const notFound = (req, res, next) => {
    const error = new Error(`Route not found: ${req.originalUrl}`);

    error.statusCode = 404;

    next(error);
};

export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    let statusCode = error.statusCode || error.status || 500;
    let message = error.message || "Internal Server Error";

    if (error.name === "MulterError") {
        statusCode =
            error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

        message =
            error.code === "LIMIT_FILE_SIZE"
                ? "PDF cannot exceed 10 MB"
                : "Invalid file upload";
    }

    if (error.type === "entity.too.large") {
        statusCode = 413;
        message = "Request payload is too large";
    }

    if (error.type === "entity.parse.failed") {
        statusCode = 400;
        message = "Invalid JSON request body";
    }

    if (error.name === "CastError") {
        statusCode = 400;
        message = "Invalid resource identifier";
    }

    if (error.name === "ValidationError") {
        statusCode = 400;
        message = "Validation failed";
    }

    if (error.code === 11000) {
        statusCode = 409;
        message = "A record with these details already exists";
    }

    if (
        error.name === "MongoServerSelectionError" ||
        error.name === "MongoNetworkError"
    ) {
        statusCode = 503;
        message = "Database service is temporarily unavailable";
    }

    if (isChatRequest(req)) {
        const upstreamStatus = getUpstreamStatus(error);

        if (isTimeoutError(error)) {
            statusCode = 504;
            message = "AI service timed out. Please try again.";
        } else if (upstreamStatus === 429) {
            statusCode = 503;
            message = "AI service is temporarily busy. Please try again later.";
        } else if ([401, 403].includes(upstreamStatus)) {
            statusCode = 503;
            message = "AI service configuration error. Please contact support.";
        } else if (upstreamStatus >= 500 && upstreamStatus <= 599) {
            statusCode = 502;
            message = "AI service is temporarily unavailable. Please try again.";
        }
    }

    if (statusCode >= 500) {
        console.error({
            message: error.message,
            name: error.name,
            code: error.code,
            status: error.status,
            statusCode: error.statusCode,
            path: req.originalUrl,
            method: req.method,
            stack: error.stack
        });

        if (![502, 503, 504].includes(statusCode)) {
            message = "Something went wrong. Please try again later.";
        }
    }

    return res.status(statusCode).json({
        success: false,
        message
    });
};
