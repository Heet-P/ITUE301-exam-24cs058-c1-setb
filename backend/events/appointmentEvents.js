const EventEmitter = require('events');

// Custom emitter class; one shared instance is exported so every file talks on the same bus.
class AppointmentEvents extends EventEmitter {}

module.exports = new AppointmentEvents();
