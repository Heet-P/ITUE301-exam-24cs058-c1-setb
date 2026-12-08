// Global logger: prints [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
// 'finish' fires after the response is sent, so the final status code is known.
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${Date.now() - start} ms]`);
  });
  next();
}

module.exports = requestLogger;
