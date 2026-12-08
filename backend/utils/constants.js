const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const VISIT_TYPES = ['in-person', 'video'];
// Order matters: a status may only move to the next one in this list
const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

module.exports = { TIME_SLOTS, VISIT_TYPES, STATUSES, STATUS_FLOW };
