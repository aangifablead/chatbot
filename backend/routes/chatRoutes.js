const express = require('express');
const Message = require('../models/Message');
const Group = require('../models/Group');
const { authMiddleware } = require('../middleware/authMiddleware');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { encryptPayload } = require('../utility/encrypt');

const sendEncrypted = (res, data) => res.json({ encryptedData: encryptPayload(data) });

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are allowed'));
    }
  }
});

const router = express.Router();

// Middleware to check if database is available
const checkDB = (req, res, next) => {
  if (!mongoose.connection.readyState) {
    return res.status(503).json({ message: 'Database connection unavailable' });
  }
  next();
};

// Upload media endpoint
router.post('/upload', checkDB, authMiddleware, upload.single('media'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  
  sendEncrypted(res, {
    url: fileUrl,
    type: req.file.mimetype.startsWith('image/') ? 'image' : 'video'
  });
});

// Delete message 
router.delete('/:messageId', checkDB, authMiddleware, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    const { forEveryone } = req.query; 
    
    if (!messageId || messageId === 'undefined') {
      return res.status(400).json({ message: 'Invalid message ID' });
    }
    
    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      if (forEveryone === 'true') {
        return res.status(400).json({ message: 'Cannot delete temporary message for everyone' });
      }
      return sendEncrypted(res, { message: 'Temporary message marked as deleted for you' });
    }
    
    // Find the message 
    const message = await Message.findById(messageId);
    
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    if (forEveryone === 'true') {
      // "Delete for everyone"
      const isSender = String(message.from) === String(userId);
      
      if (!isSender) {
        return res.status(403).json({ message: 'Only the sender can delete for everyone' });
      }
      
      if (message.mediaUrl && (message.type === 'image' || message.type === 'video')) {
        const filename = message.mediaUrl.split('/').pop();
        const filePath = path.join(__dirname, '../uploads', filename);
      
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
      
      message.message = '';
      message.mediaUrl = '';
      message.type = 'deleted';
      await message.save();
      
      sendEncrypted(res, { message: 'Message deleted for everyone', updatedMessage: message });
    } else {
      // "Delete for me" 
      if (!message.deletedForUsers.includes(userId)) {
        message.deletedForUsers.push(userId);
        await message.save();
      }
      
      sendEncrypted(res, { message: 'Message marked as deleted for you' });
    }
  } catch (err) {
    console.error("Error deleting message:", err);
    res.status(500).json({ message: "Error deleting message" });
  }
});

// Star/Unstar message
router.post('/:messageId/star', checkDB, authMiddleware, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    
    if (!mongoose.Types.ObjectId.isValid(messageId)) {
      return res.status(400).json({ message: 'Invalid message ID' });
    }
    
    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ message: 'Message not found' });
    }
    
    const starredIndex = message.starredBy.findIndex(id => id.toString() === userId.toString());
    if (starredIndex === -1) {
      message.starredBy.push(userId);
    } else {
      message.starredBy.splice(starredIndex, 1);
    }
    
    await message.save();
    sendEncrypted(res, { message: 'Message star toggled', starred: starredIndex === -1 });
  } catch (err) {
    console.error("Error starring message:", err);
    res.status(500).json({ message: "Error starring message" });
  }
});

// Get unread message counts 
router.get('/unread-counts', checkDB, authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const unreadPrivateMessages = await Message.aggregate([
      {
        $match: {
          to: new mongoose.Types.ObjectId(userId),
          seen: false,
          deletedForUsers: { $ne: new mongoose.Types.ObjectId(userId) }
        }
      },
      {
        $group: {
          _id: "$from",
          count: { $sum: 1 }
        }
      }
    ]);
    
    const userGroups = await Group.find({ members: userId });
    const groupIds = userGroups.map(group => group._id);
    
    const unreadGroupMessages = await Message.aggregate([
      {
        $match: {
          groupId: { $in: groupIds.map(id => new mongoose.Types.ObjectId(id)) },
          seen: false,
          from: { $ne: new mongoose.Types.ObjectId(userId) },
          deletedForUsers: { $ne: new mongoose.Types.ObjectId(userId) }
        }
      },
      {
        $group: {
          _id: "$groupId",
          count: { $sum: 1 }
        }
      }
    ]);
    
    const formattedPrivate = unreadPrivateMessages.map(item => ({
      _id: item._id.toString(),
      count: item.count
    }));
    
    const formattedGroup = unreadGroupMessages.map(item => ({
      _id: item._id.toString(),
      count: item.count
    }));
    
    sendEncrypted(res, {
      private: formattedPrivate,
      group: formattedGroup
    });
  } catch (err) {
    console.error("Error fetching unread counts:", err);
    res.status(500).json({ message: "Error fetching unread counts" });
  }
});

// Mark messages as read
router.post('/mark-as-read', checkDB, authMiddleware, async (req, res) => {
  try {
    const { chatId, type } = req.body; 
    const userId = req.user.id;
    
    let updateQuery = {};
    
    if (type === 'private') {
      updateQuery = {
        to: userId,
        from: new mongoose.Types.ObjectId(chatId),
        seen: false,
        deletedForUsers: { $ne: new mongoose.Types.ObjectId(userId) }
      };
    } else if (type === 'group') {
      updateQuery = {
        groupId: new mongoose.Types.ObjectId(chatId),
        seen: false,
        from: { $ne: new mongoose.Types.ObjectId(userId) },
        deletedForUsers: { $ne: new mongoose.Types.ObjectId(userId) }
      };
    }
    
    await Message.updateMany(updateQuery, { seen: true });
    sendEncrypted(res, { success: true });
  } catch (err) {
    console.error("Error marking messages as read:", err);
    res.status(500).json({ message: "Error marking messages as read" });
  }
});

// Get messages with a specific user 
router.get('/:userId', checkDB, authMiddleware, async (req, res) => {
  const myId = req.user.id;
  const otherId = req.params.userId;

  const history = await Message.find({
    $and: [
      {
        $or: [{ from: myId, to: otherId }, { from: otherId, to: myId }]
      },
      {
        deletedForUsers: { $ne: myId }
      }
    ]
  }).populate('from', 'name avatar').populate('to', 'name avatar').sort({ time: 1 });

  sendEncrypted(res, history);
})

// Get group messages
router.get('/group/:groupId', checkDB, authMiddleware, async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    // Verify user is a member of the group
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    if (!group.members.includes(userId)) {
      return res.status(403).json({ message: 'You are not a member of this group' });
    }

    // Fetch group messages
    const messages = await Message.find({
      groupId: groupId,
      deletedForUsers: { $ne: userId }
    })
    .populate('from', 'name avatar')
    .sort({ time: 1 });

    sendEncrypted(res, messages);
  } catch (err) {
    console.error("Error fetching group messages:", err);
    res.status(500).json({ message: "Error fetching group messages" });
  }
});

router.post('/', checkDB, authMiddleware, async (req, res) => {
  const { to, message, type, mediaUrl } = req.body;
  const from = req.user.id;
  const m = await Message.create({ from, to, message: message || '', type, mediaUrl }); 
  await m.populate('from', 'name avatar');
  await m.populate('to', 'name avatar');
  sendEncrypted(res, m);
});


module.exports = router;