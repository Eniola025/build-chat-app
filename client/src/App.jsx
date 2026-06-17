import { useEffect, useState } from 'react'
import Login from './Login'
import RoomList from './RoomList'
import ChatRoom from './ChatRoom'
import api from './api'
import { connectSocket, disconnectSocket } from './socket'

export default function App() {
  const [user, setUser] = useState(null)
  const [rooms, setRooms] = useState([])
  const [activeRoom, setActiveRoom] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    if (token && savedUser) {
      setUser(JSON.parse(savedUser))
      connectSocket(token)
    }
  }, [])

  useEffect(() => {
    if (user) fetchRooms()
  }, [user])

  const fetchRooms = async () => {
    const res = await api.get('/api/rooms')
    setRooms(res.data.data)
  }

  const handleLogin = (token, userData) => {
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
    connectSocket(token)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    disconnectSocket()
    setUser(null)
    setActiveRoom(null)
  }

  const handleCreateRoom = async (name) => {
    await api.post('/api/rooms', { name, isPrivate: false })
    fetchRooms()
  }

  if (!user) return <Login onLogin={handleLogin} />

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-slate-800 border-b border-slate-700 px-4 py-2 flex justify-between items-center">
        <span className="text-white text-sm">Logged in as <strong>{user.username}</strong></span>
        <button onClick={handleLogout} className="text-xs text-slate-400 hover:text-rose-400">Log out</button>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <RoomList rooms={rooms} activeRoom={activeRoom} onSelect={setActiveRoom} onCreate={handleCreateRoom} />
        <ChatRoom room={activeRoom} username={user.username} />
      </div>
    </div>
  )
}
