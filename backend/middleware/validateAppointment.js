const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../utils/constants');

// Validates the POST /appointments body and answers 400 before any database call.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!mongoose.isValidObjectId(doctorId)) {
    errors.push('doctorId must be a valid id');
  }

  const parsed = new Date(date);
  if (!date || Number.isNaN(parsed.getTime())) {
    errors.push('date must be a valid date');
  } else {
    // Compare day only (UTC) so "today" is still allowed
    const today = new Date();
    const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    const chosenUtc = Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
    if (chosenUtc < todayUtc) errors.push('date cannot be in the past');
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  }

  // visitType is optional (defaults to in-person) but must be valid when sent
  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({ success: false, message: errors.join(', '), errors });
  }
  next();
}

module.exports = validateAppointment;
