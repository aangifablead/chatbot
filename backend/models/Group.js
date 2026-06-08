const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    avatar: {
        type: String,       
        default: ""     
    },
    members: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User'}],
    },
    admin: {
        type: mongoose.Schema.Types.ObjectId, ref: 'User',
    },
    createdAt: {
        type: Date,
        default: Date.now,
    }
});

module.exports = mongoose.model('Group', groupSchema);