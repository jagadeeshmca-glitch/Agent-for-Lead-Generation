function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

function errorHandler(err, _req, res, _next) {
  const providerCode =
    err?.status ||
    err?.error?.code ||
    err?.error?.status ||
    err?.cause?.status ||
    err?.cause?.code;

  const isQuotaError =
    providerCode === 429 ||
    providerCode === '429' ||
    providerCode === 'RESOURCE_EXHAUSTED' ||
    /quota|rate limit|resource exhausted/i.test(String(err?.message || err));

  const statusCode = isQuotaError ? 429 : (err.statusCode || 500);
  let message = err.message || 'Internal server error';

  if (isQuotaError) {
    message =
      'Gemini API quota or rate limit exceeded. Check the API quota and billing in Google AI Studio, then try again.';
  }

  console.error('[Error]', err);
  res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = { notFound, errorHandler };