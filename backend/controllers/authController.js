const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// POST /api/v1/auth/register - role is always 'patient', whatever the client sends
async function register(req, res) {
  const { name, email, password, phone } = req.body || {};

  if (!password || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
  }

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, phone, role: 'patient' });

  res.status(201).json({
    success: true,
    message: 'Registered successfully',
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
  });
}

// POST /api/v1/auth/login - returns a JWT (id + role) valid for 1 hour
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  // password has select:false, so ask for it explicitly
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  const passwordOk = user && (await bcrypt.compare(password, user.password));

  if (!passwordOk) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });

  res.json({
    success: true,
    token,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
}

module.exports = { register, login };
