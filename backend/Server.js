require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const connectDB = require('./Config/db');
const { encryptPayload, decryptPayload } = require('./utility/encrypt'); // IMPORTED UTILITY
const authRoutes = require('./routes/authRoutes');
const chatRoutes = require('./routes/chatRoutes');
const groupRoutes = require('./routes/groupRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const aiRoutes = require('./routes/aiRoutes');
const { socketAuthenticate } = require('./middleware/authMiddleware');
const Message = require('./models/Message');
const User = require('./models/User');
const Group = require('./models/Group');
const mongoose = require('mongoose');

connectDB();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));

// Global decryption middleware
app.use((req, res, next) => {
  if (req.body && req.body.encryptedData) {
    try {
      req.body = decryptPayload(req.body.encryptedData);
    } catch (e) {
      return res.status(400).json({ message: "Invalid encrypted payload" });
    }
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/messages', chatRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/notification', notificationRoutes);
app.use('/api/ai', aiRoutes);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: 'http://localhost:5173', methods: ['GET', 'POST'] }
});

io.use(socketAuthenticate);

io.on('connection', async (socket) => {
  
  socket.on("send_message", async (rawData) => {
    try {
      const data = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      const msg = await Message.create({
        from: socket.userId,
        to: data.to,
        message: data.message || '',
        type: data.type || "text",
        mediaUrl: data.mediaUrl,
        replyTo: data.replyTo || null
      });
      if (data.replyTo) {
        await msg.populate("replyTo");
      }
      await msg.populate("to", "name avatar");
      const me = await User.findById(socket.userId).select("name avatar");

      const responseData = { ...msg.toObject(), id: data.id, from: me, to: msg.to };

      // ENCRYPTED RESPONSE
      const encryptedData = encryptPayload(responseData);

      io.to(data.to).emit("receive_message", { encryptedData });
      io.to(socket.userId).emit("receive_message", { encryptedData });
      
    } catch (err) { console.error(err); }
  });

  socket.on('send_group_message', async (rawData) => {
    try {
      const messageData = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      const groupMessage = await Message.create({ 
        from: socket.userId,
        groupId: messageData.groupId,
        message: messageData.message || '',
        type: messageData.type || "text",
        mediaUrl: messageData.mediaUrl,
        replyTo: messageData.replyTo || null
      });
      if (messageData.replyTo) {
        await groupMessage.populate("replyTo");
      }
      await groupMessage.populate('from', 'name avatar');
      
      const responseData = { ...groupMessage.toObject(), id: messageData.id };
      
      // ENCRYPTED GROUP RESPONSE
      const encryptedData = encryptPayload(responseData);

      const group = await Group.findById(messageData.groupId);
      group.members.forEach(memberId => {
        io.to(String(memberId)).emit('receive_group_message', { encryptedData });
      });
    } catch (err) { console.error(err); }
  });

  socket.on('typing', (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      if (payload.type === 'group') {
        socket.to(String(payload.to)).emit('typing', payload);
      } else {
        io.to(String(payload.to)).emit('typing', payload);
      }
    } catch (err) { console.error(err); }
  });

  socket.on('disconnect', () => { /* ... */ });

  // Premium Chat Features
  socket.on('message_delivered', async (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      await Message.updateOne({ _id: payload.messageId }, { status: 'delivered' });
      io.to(String(payload.senderId)).emit('message_status_update', {
        messageId: payload.messageId,
        status: 'delivered',
        chatId: payload.chatId
      });
    } catch (err) { console.error(err); }
  });

  socket.on('messages_read', async (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      await Message.updateMany(
        { _id: { $in: payload.messageIds } },
        { status: 'read', seen: true }
      );
      io.to(String(payload.senderId)).emit('message_status_update', {
        messageIds: payload.messageIds,
        status: 'read',
        chatId: payload.chatId
      });
    } catch (err) { console.error(err); }
  });

  socket.on('add_reaction', async (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      const message = await Message.findById(payload.messageId);
      if (message) {
        // Remove existing reaction by this user if any
        message.reactions = message.reactions.filter(r => String(r.user) !== String(socket.userId));
        if (payload.emoji) {
          message.reactions.push({ emoji: payload.emoji, user: socket.userId });
        }
        await message.save();
        await message.populate('reactions.user', 'name avatar');
        
        const responseData = { messageId: message._id, reactions: message.reactions };
        const encryptedData = encryptPayload(responseData);
        
        if (message.groupId) {
          const group = await Group.findById(message.groupId);
          group.members.forEach(memberId => {
            io.to(String(memberId)).emit('reaction_added', { encryptedData });
          });
        } else {
          io.to(String(message.to)).emit('reaction_added', { encryptedData });
          io.to(String(message.from)).emit('reaction_added', { encryptedData });
        }
      }
    } catch (err) { console.error(err); }
  });

  socket.on('delete_message_for_everyone', async (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      const message = await Message.findById(payload.messageId);
      if (message) {
        if (message.groupId) {
          const group = await Group.findById(message.groupId);
          group.members.forEach(memberId => {
            io.to(String(memberId)).emit('delete_message_for_everyone', { messageId: payload.messageId, updatedMessage: payload.updatedMessage });
          });
        } else {
          io.to(String(message.to)).emit('delete_message_for_everyone', { messageId: payload.messageId, updatedMessage: payload.updatedMessage });
          io.to(String(message.from)).emit('delete_message_for_everyone', { messageId: payload.messageId, updatedMessage: payload.updatedMessage });
        }
      }
    } catch (err) { console.error(err); }
  });

  socket.on('message_starred', async (rawData) => {
    try {
      const payload = rawData.encryptedData ? decryptPayload(rawData.encryptedData) : rawData;
      const message = await Message.findById(payload.messageId);
      if (message) {
        if (message.groupId) {
          const group = await Group.findById(message.groupId);
          group.members.forEach(memberId => {
            io.to(String(memberId)).emit('message_starred', { messageId: payload.messageId, starredBy: payload.starredBy });
          });
        } else {
          io.to(String(message.to)).emit('message_starred', { messageId: payload.messageId, starredBy: payload.starredBy });
          io.to(String(message.from)).emit('message_starred', { messageId: payload.messageId, starredBy: payload.starredBy });
        }
      }
    } catch (err) { console.error(err); }
  });

});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on ${PORT}`));