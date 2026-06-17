const Room = require('../models/Room')
const Message = require('../models/Message')

const listRooms = async (req, res) => {
  // Rooms visible to this user: public rooms, or private rooms they're a member of
  const rooms = await Room.find({
    $or: [{ isPrivate: false }, { members: req.user.id }],
  }).select('name isPrivate members')
  res.status(200).json({ success: true, data: rooms })
}

const createRoom = async (req, res) => {
  const { name, isPrivate } = req.body
  if (!name || name.trim() === '') {
    return res.status(400).json({ success: false, error: 'Room name is required' })
  }
  const existing = await Room.findOne({ name })
  if (existing) {
    return res.status(409).json({ success: false, error: 'Room name already exists' })
  }
  const room = await Room.create({
    name,
    isPrivate: Boolean(isPrivate),
    members: [req.user.id],
    createdBy: req.user.id,
  })
  res.status(201).json({ success: true, data: room })
}

// Fetch recent message history for a room — used on join
const getRoomHistory = async (req, res) => {
  const { roomId } = req.params
  const room = await Room.findById(roomId)
  if (!room) {
    return res.status(404).json({ success: false, error: 'Room not found' })
  }
  // Server-side access validation: private rooms require membership
  if (room.isPrivate && !room.members.some((m) => m.toString() === req.user.id)) {
    return res.status(403).json({ success: false, error: 'Not a member of this private room' })
  }

  const messages = await Message.find({ room: roomId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()

  res.status(200).json({ success: true, data: messages.reverse() })
}

module.exports = { listRooms, createRoom, getRoomHistory }
