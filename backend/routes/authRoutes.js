const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const mongoose = require('mongoose');
const { sendPasswordResetEmail } = require('../utility/email');
const { encryptPayload } = require('../utility/encrypt.js'); // Your new utility
const crypto = require('crypto');
const router = express.Router();

const checkDB = (req, res, next) => {
  if (!mongoose.connection.readyState) {
    return res.status(503).json({ message: 'Database connection unavailable' });
  }
  next();
};

// Helper for sending encrypted responses
const sendEncrypted = (res, data) => res.json({ encryptedData: encryptPayload(data) });

router.post('/register', checkDB, async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, avatar: '/avatar.png' });
    sendEncrypted(res, { user });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.post('/login', checkDB, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: 'User not found' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Wrong password' });

    // Ensure JWT_SECRET exists in .env
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    sendEncrypted(res, { token, user });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/forgot-password', checkDB, async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.json({ message: 'Link sent if registered.' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 3600000;
    await user.save();

    await sendPasswordResetEmail(user.email, resetToken, user.name);
    res.json({ message: 'Link sent if registered.' });
  } catch (err) {
    res.json({ message: 'Link sent if registered.' });
  }
});

router.post('/reset-password', checkDB, async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() } });

    if (!user) return res.status(400).json({ message: 'Token invalid or expired.' });

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: 'Password reset successful.' });
  } catch (err) {
    res.status(500).json({ message: 'Error resetting password.' });
  }
});

router.get('/users', checkDB, async (req, res) => {
  try {
    const users = await User.find({}, 'name email avatar');
    sendEncrypted(res, users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/users/:id', checkDB, async (req, res) => {
  try {
    const user = await User.findById(req.params.id, 'name email avatar');
    if (!user) return res.status(404).json({ message: 'User not found' });
    sendEncrypted(res, user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/profile', checkDB, async (req, res) => {
  try {
    const { userId, name, email, avatar } = req.body;
    const updatedUser = await User.findByIdAndUpdate(userId, { name, email, avatar }, { new: true, select: 'name email avatar' });
    if (!updatedUser) return res.status(404).json({ message: 'User not found' });
    sendEncrypted(res, updatedUser);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;