const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  avatar: String,
  lastSeen: { type: Date, default: Date.now },
  pushSubscription: {
    endpoint: String,
    keys: {
      p256dh : String,
      auth: String
    }
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date
});

module.exports = mongoose.model('User', UserSchema);
