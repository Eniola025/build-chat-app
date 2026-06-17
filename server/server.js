require('dotenv').config()
const express = require('express')
const http = require('http')
const cors = require('cors')
const { Server } = require('socket.io')

const connectDB = require('./config/db')
const authRoutes = require('./routes/auth')
const roomRoutes = require('./routes/rooms')
const initChatSocket = require('./sockets/chatSocket')

const app = express()
const server = http.createServer(app)

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, credentials: true },
})

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }))
app.use(express.json())

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Chat App API is running' })
})

app.use('/api/auth', authRoutes)
app.use('/api/rooms', roomRoutes)

initChatSocket(io)

const PORT = process.env.PORT || 5000

const start = async () => {
  await connectDB()
  server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
}

start()
