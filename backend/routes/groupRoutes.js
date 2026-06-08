const express = require("express");
const router = express.Router();
const Group = require("../models/Group");
const Message = require("../models/Message");
const { authMiddleware } = require("../middleware/authMiddleware");
const mongoose = require("mongoose");
const { encryptPayload } = require("../utility/encrypt");

const sendEncrypted = (res, data) => res.json({ encryptedData: encryptPayload(data) });

// DB check
const checkDB = (req, res, next) => {
if (!mongoose.connection.readyState) {
return res.status(503).json({ message: "Database connection unavailable" });
}
next();
};

// Create group
router.post("/", checkDB, authMiddleware, async (req, res) => {
try {
const { name, members } = req.body;

const group = new Group({
  name,
  members: [...members, req.user.id],
  admin: req.user.id,
});

await group.save();
await group.populate("members", "name email avatar");
await group.populate("admin", "name email avatar");

res.status(201);
sendEncrypted(res, group);


} catch (err) {
res.status(400).json({ message: err.message });
}
});

// Get user groups
router.get("/", checkDB, authMiddleware, async (req, res) => {
try {
const groups = await Group.find({ members: req.user.id })
.populate("members", "name email avatar")
.populate("admin", "name email avatar");

sendEncrypted(res, groups);


} catch (err) {
res.status(500).json({ message: err.message });
}
});

// Get group messages
router.get("/:groupId/messages", checkDB, authMiddleware, async (req, res) => {
try {
const messages = await Message.find({ groupId: new mongoose.Types.ObjectId(req.params.groupId) }).populate(
"from",
"name avatar"
);

res.status(200);
sendEncrypted(res, messages);

} catch (err) {
res.status(500).json({ message: err.message });
}
});

// Send group message
router.post("/:groupId/messages", checkDB, authMiddleware, async (req, res) => {
try {
const msg = new Message({
from: req.user.id,
groupId: new mongoose.Types.ObjectId(req.params.groupId),
message: req.body.message,
type: "text",
});

await msg.save();
await msg.populate("from", "name avatar");

res.status(201);
sendEncrypted(res, msg);

} catch (err) {
res.status(500).json({ message: err.message });
}
});

// Update avatar
router.put("/:groupId/avatar", checkDB, authMiddleware, async (req, res) => {
try {
const { avatar } = req.body;
const group = await Group.findById(req.params.groupId);

if (!group) return res.status(404).json({ message: "Group not found" });

if (group.admin.toString() !== req.user.id)
  return res.status(403).json({ message: "Only admin can update" });

group.avatar = avatar;
await group.save();
await group.populate("members", "name email avatar");

if (req.io)
  req.io.to(req.params.groupId).emit("group_avatar_updated", {
    groupId: group._id,
  });

sendEncrypted(res, group);

} catch (err) {
res.status(500).json({ message: err.message });
}
});

// Add member
router.put("/:groupId/add-member", checkDB, authMiddleware, async (req, res) => {
try {
const { userId } = req.body;

const group = await Group.findById(req.params.groupId);
if (!group) return res.status(404).json({ message: "Group not found" });

if (group.admin.toString() !== req.user.id)
  return res.status(403).json({ message: "Only admin can add members" });

if (group.members.includes(userId))
  return res.status(400).json({ message: "Already a member" });

group.members.push(userId);
await group.save();
await group.populate("members", "name email avatar");

if (req.io)
  req.io.to(req.params.groupId).emit("group_member_added", {
    groupId: group._id,
    userId,
  });

sendEncrypted(res, group);

} catch (err) {
res.status(500).json({ message: err.message });
}
});

// Remove member
router.put(
"/:groupId/remove-member",
checkDB,
authMiddleware,
async (req, res) => {
try {
const { userId } = req.body;

  const group = await Group.findById(req.params.groupId);
  if (!group) return res.status(404).json({ message: "Group not found" });

  if (group.admin.toString() !== req.user.id)
    return res.status(403).json({ message: "Not authorized" });

  group.members = group.members.filter((m) => m.toString() !== userId);
  await group.save();
  await group.populate("members", "name email avatar");

  if (req.io)
    req.io.to(req.params.groupId).emit("group_member_removed", {
      groupId: group._id,
      userId,
    });

  sendEncrypted(res, group);
} catch (err) {
  res.status(500).json({ message: err.message });
}
}
);

// Delete group
router.delete("/:groupId", checkDB, authMiddleware, async (req, res) => {
try {
const group = await Group.findById(req.params.groupId);
if (!group) return res.status(404).json({ message: "Group not found" });

if (group.admin.toString() !== req.user.id)
  return res.status(403).json({ message: "Not authorized" });

await Group.findByIdAndDelete(group._id);
await Message.deleteMany({ groupId: group._id });

if (req.io)
  req.io.to(req.params.groupId).emit("group_deleted", {
    groupId: req.params.groupId,
  });

sendEncrypted(res, { message: "Group deleted successfully" });


} catch (err) {
res.status(500).json({ message: err.message });
}
});

module.exports = router;
