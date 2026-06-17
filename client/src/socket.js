import { io } from 'socket.io-client'

let socket = null

export function connectSocket(token) {
  socket = io(import.meta.env.VITE_API_URL, {
    auth: { token }, // sent during the handshake, verified server-side
  })
  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
