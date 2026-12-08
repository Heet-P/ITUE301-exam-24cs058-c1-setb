// Global error handler (registered last). Converts database errors to clean JSON.
// Never sends the stack trace to the client.
function errorHandler(err, req, res, next) {
  // Mongoose schema validation failed -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: errors.join(', '), errors });
  }

  // Duplicate key (e.g. email already registered) -> 409
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'value';
    return res.status(409).json({ success: false, message: `${field} already exists` });
  }

  // Invalid ObjectId in a query/param -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid ${err.path}: ${err.value}` });
  }

  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  }

  console.error('Unexpected error:', err.message);
  res.status(500).json({ success: false, message: 'Something went wrong on the server' });
}

module.exports = errorHandler;
