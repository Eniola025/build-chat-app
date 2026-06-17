const { verifyToken } = require('../middleware/protect')
const Room = require('../models/Room')
const Message = require('../models/Message')

// Tracks who is online in each room: Map<roomId, Map<userId, username>>
const roomPresence = new Map()

const addPresence = (roomId, userId, username) => {
  if (!roomPresence.has(roomId)) roomPresence.set(roomId, new Map())
  roomPresence.get(roomId).set(userId, username)
}

const removePresence = (roomId, userId) => {
  if (roomPresence.has(roomId)) {
    roomPresence.get(roomId).delete(userId)
    if (roomPresence.get(roomId).size === 0) roomPresence.delete(roomId)
  }
}

const getOnlineList = (roomId) => {
  if (!roomPresence.has(roomId)) return []
  return Array.from(roomPresence.get(roomId).values())
}

function initChatSocket(io) {
  // ── Authentication middleware on the socket handshake ──
  // Runs once per connection, BEFORE any event handlers attach.
  // Anonymous connections (no/invalid token) are rejected outright.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) {
      return next(new Error('Authentication required: no token provided'))
    }
    try {
      const decoded = verifyToken(token) // throws if invalid/expired
      socket.user = { id: decoded.id, username: decoded.username }
      next()
    } catch {
      next(new Error('Authentication failed: invalid or expired token'))
    }
  })

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.user.username} (${socket.id})`)

    // Track which room(s) this socket is currently in, for cleanup on disconnect
    let currentRoomId = null
    let typingTimeout = null

    // ── join_room ──
    // payload: { roomId }
    socket.on('join_room', async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId)
        if (!room) {
          return socket.emit('error_event', { message: 'Room not found' })
        }

        // Server-side access validation — never trust the client's claim
        // that it's allowed into a private room.
        const isMember = room.members.some((m) => m.toString() === socket.user.id)
        if (room.isPrivate && !isMember) {
          return socket.emit('error_event', { message: 'Access denied: private room' })
        }

        // Leave any previous room first
        if (currentRoomId) {
          socket.leave(currentRoomId)
          removePresence(currentRoomId, socket.user.id)
          io.to(currentRoomId).emit('presence_update', { online: getOnlineList(currentRoomId) })
        }

        socket.join(roomId)
        currentRoomId = roomId
        addPresence(roomId, socket.user.id, socket.user.username)

        // Fetch recent history on join
        const history = await Message.find({ room: roomId })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean()

        socket.emit('room_history', { roomId, messages: history.reverse() })

        // Tell everyone in the room (including the joiner) who's online now
        io.to(roomId).emit('presence_update', { online: getOnlineList(roomId) })

        // Notify others a user joined
        socket.to(roomId).emit('user_joined', { username: socket.user.username })
      } catch (error) {
        socket.emit('error_event', { message: 'Failed to join room' })
      }
    })

    // ── send_message ──
    // payload: { roomId, text }
    socket.on('send_message', async ({ roomId, text }) => {
      try {
        if (!roomId || !text || text.trim() === '') {
          return socket.emit('error_event', { message: 'roomId and text are required' })
        }
        if (roomId !== currentRoomId) {
          return socket.emit('error_event', { message: 'You have not joined this room' })
        }

        const message = await Message.create({
          room: roomId,
          sender: socket.user.id,
          senderUsername: socket.user.username,
          text: text.trim(),
        })

        // Broadcast room-scoped — only sockets in this room receive it
        io.to(roomId).emit('new_message', {
          _id: message._id,
          room: message.room,
          sender: message.sender,
          senderUsername: message.senderUsername,
          text: message.text,
          createdAt: message.createdAt,
        })
      } catch (error) {
        socket.emit('error_event', { message: 'Failed to send message' })
      }
    })

    // ── typing ──
    // payload: { roomId, isTyping }
    // Debounced server-side: a stop-typing event auto-fires if the
    // client never explicitly sends isTyping:false (e.g. it crashes).
    socket.on('typing', ({ roomId, isTyping }) => {
      if (roomId !== currentRoomId) return

      socket.to(roomId).emit('typing_update', {
        username: socket.user.username,
        isTyping: Boolean(isTyping),
      })

      clearTimeout(typingTimeout)
      if (isTyping) {
        typingTimeout = setTimeout(() => {
          socket.to(roomId).emit('typing_update', { username: socket.user.username, isTyping: false })
        }, 3000) // auto-clear after 3s of silence
      }
    })

    // ── leave_room ──
    socket.on('leave_room', ({ roomId }) => {
      if (roomId === currentRoomId) {
        socket.leave(roomId)
        removePresence(roomId, socket.user.id)
        io.to(roomId).emit('presence_update', { online: getOnlineList(roomId) })
        socket.to(roomId).emit('user_left', { username: socket.user.username })
        currentRoomId = null
      }
    })

    // ── disconnect ──
    socket.on('disconnect', () => {
      if (currentRoomId) {
        removePresence(currentRoomId, socket.user.id)
        io.to(currentRoomId).emit('presence_update', { online: getOnlineList(currentRoomId) })
        socket.to(currentRoomId).emit('user_left', { username: socket.user.username })
      }
      clearTimeout(typingTimeout)
      console.log(`Socket disconnected: ${socket.user.username} (${socket.id})`)
    })
  })
}

module.exports = initChatSocket
