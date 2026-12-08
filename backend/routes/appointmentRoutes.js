const express = require('express');
const {
  bookAppointment,
  myAppointments,
  cancelAppointment,
  updateStatus,
} = require('../controllers/appointmentController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');

const router = express.Router();

router.post('/', authGuard, authorize('patient'), validateAppointment, bookAppointment);
router.get('/my', authGuard, authorize('patient'), myAppointments);
router.patch('/:id/cancel', authGuard, cancelAppointment); // owner check is inside the controller
router.patch('/:id/status', authGuard, authorize('doctor'), updateStatus);

module.exports = router;
