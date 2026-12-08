const Doctor = require('../models/Doctor');
const { cache, DOCTORS_KEY } = require('../utils/cache');

// GET /api/v1/doctors - served from node-cache when possible (X-Cache: HIT / MISS)
async function listDoctors(req, res) {
  const cached = cache.get(DOCTORS_KEY);
  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, doctors: cached });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_KEY, doctors);
  res.set('X-Cache', 'MISS');
  res.json({ success: true, doctors });
}

// PATCH /api/v1/doctors/:id - toggles isAvailable, then clears the cache
async function toggleAvailability(req, res) {
  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) {
    return res.status(404).json({ success: false, message: 'Doctor not found' });
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();
  cache.del(DOCTORS_KEY); // next GET /doctors is a MISS and shows the new value

  res.json({ success: true, doctor });
}

module.exports = { listDoctors, toggleAvailability };
