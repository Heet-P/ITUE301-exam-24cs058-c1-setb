const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Simulates sending an SMS reminder (takes 2 seconds)
appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} - ${appointmentNo} (${doctorName}, ${date} ${timeSlot})`);
    await delay(2000);
    console.log(`[REMINDER] done ${new Date().toISOString()} - ${appointmentNo}`);
  } catch (err) {
    // A failing listener must never crash the server
    console.error('[REMINDER] failed:', err.message);
  }
});
