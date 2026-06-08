const mongoose = require('mongoose');

const ChatSchema = new mongoose.Schema({
    members: {
        type: [String],
    },
    lastMessage: {
        type: String,
    },
    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

module.exports = mongoose.model('Chat', ChatSchema);