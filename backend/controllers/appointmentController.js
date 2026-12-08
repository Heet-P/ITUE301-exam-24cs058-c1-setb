const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const calculateFee = require('../utils/calculateFee');
const { STATUS_FLOW } = require('../utils/constants');
const appointmentEvents = require('../events/appointmentEvents');

// MS + timestamp + 3 random digits
function generateAppointmentNo() {
  const random = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${random}`;
}

// Convert any date input to midnight UTC so two bookings on the same day compare equal
function toUtcMidnight(input) {
  const d = new Date(input);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

// POST /api/v1/appointments (body already checked by validateAppointment)
async function bookAppointment(req, res) {
  const { doctorId, timeSlot } = req.body;
  const visitType = req.body.visitType || 'in-person';
  const date = toUtcMidnight(req.body.date);

  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isAvailable) {
    return res.status(400).json({ success: false, message: 'Doctor does not exist or is not available' });
  }

  // Slot clash: same doctor, date and slot, and not cancelled
  const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
  if (clash) {
    return res.status(409).json({ success: false, message: 'This slot is already booked for the doctor' });
  }

  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee: calculateFee(doctor.consultationFee, visitType), // client-sent fee is ignored
  });

  // Fire-and-forget: the listener runs in the background, we do not await it
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: appointment.date.toISOString().slice(0, 10),
    timeSlot: appointment.timeSlot,
  });

  res.status(201).json({ success: true, message: 'Appointment booked', appointment });
}

// GET /api/v1/appointments/my
async function myAppointments(req, res) {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, createdAt: -1 })
    .populate('doctorId', 'name specialization');

  res.json({ success: true, appointments });
}

// GET /api/v1/appointments - doctors see every appointment (earliest first) to run the visit flow
async function listAllAppointments(req, res) {
  const appointments = await Appointment.find()
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name phone')
    .populate('doctorId', 'name specialization');

  res.json({ success: true, appointments });
}

// PATCH /api/v1/appointments/:id/cancel
async function cancelAppointment(req, res) {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }
  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You can cancel only your own appointment' });
  }
  if (appointment.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  res.json({ success: true, appointment });
}

// PATCH /api/v1/appointments/:id/status - forward-only: booked -> checked-in -> in-consultation -> completed
async function updateStatus(req, res) {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: 'Appointment not found' });
  }

  const currentIndex = STATUS_FLOW.indexOf(appointment.status);
  const nextStatus = STATUS_FLOW[currentIndex + 1];

  if (currentIndex === -1 || !nextStatus) {
    return res.status(400).json({ success: false, message: `Cannot change a ${appointment.status} appointment` });
  }
  // If the client names a target status, it must be exactly the next one
  if (req.body?.status && req.body?.status !== nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid move: ${appointment.status} can only move to ${nextStatus}`,
    });
  }

  appointment.status = nextStatus;
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  res.json({ success: true, appointment });
}

module.exports = { bookAppointment, myAppointments, listAllAppointments, cancelAppointment, updateStatus };
