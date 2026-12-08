require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Doctor = require('./models/Doctor');
const Appointment = require('./models/Appointment');

// Run with: npm run seed  (clears Users, Doctors and Appointments, then inserts demo data)
async function seed() {
  await mongoose.connect(process.env.MONGO_URI);

  await Appointment.deleteMany({});
  await Doctor.deleteMany({});
  await User.deleteMany({});

  await Doctor.insertMany([
    { name: 'Dr. Asha Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
    { name: 'Dr. Rohan Shah', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Neha Patel', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
    { name: 'Dr. Vikram Rao', specialization: 'Orthopedics', consultationFee: 1000, isAvailable: false },
  ]);

  const password = await bcrypt.hash('password123', 10);
  await User.insertMany([
    { name: 'Dr. Login', email: 'doctor@medislot.com', password, phone: '9000000001', role: 'doctor' },
    { name: 'Admin User', email: 'admin@medislot.com', password, phone: '9000000002', role: 'admin' },
    { name: 'Demo Patient', email: 'patient@medislot.com', password, phone: '9000000003', role: 'patient' },
  ]);

  console.log('Seeded 4 doctors (1 unavailable) and 3 users (password: password123)');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
