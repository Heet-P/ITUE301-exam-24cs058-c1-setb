// Role check. Must run after authGuard because it reads req.user.role.
// Usage: router.patch('/x', authGuard, authorize('doctor'), handler)
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You are not allowed to do this' });
    }
    next();
  };
}

module.exports = authorize;
