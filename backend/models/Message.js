const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group'},
  message: { type: String }, 
  type: { type: String, default: 'text' }, 
  mediaUrl: { type: String },
  time: { type: Date, default: Date.now },
  seen: { type: Boolean, default: false }, // legacy, keeping for backward compatibility
  status: { type: String, enum: ['sent', 'delivered', 'read'], default: 'sent' },
  replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  reactions: [{
    emoji: { type: String },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  deletedForUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  starredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
});

module.exports = mongoose.model('Message', MessageSchema);