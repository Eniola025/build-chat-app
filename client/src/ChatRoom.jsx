import { useEffect, useRef, useState } from 'react'
import { getSocket } from './socket'

export default function ChatRoom({ room, username }) {
  const [messages, setMessages] = useState([])
  const [online, setOnline] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [text, setText] = useState('')
  const bottomRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  useEffect(() => {
    const socket = getSocket()
    if (!socket || !room) return

    socket.emit('join_room', { roomId: room._id })

    const onHistory = ({ roomId, messages }) => {
      if (roomId === room._id) setMessages(messages)
    }
    const onNewMessage = (msg) => {
      if (msg.room === room._id) setMessages((prev) => [...prev, msg])
    }
    const onPresence = ({ online }) => setOnline(online)
    const onTyping = ({ username: who, isTyping }) => {
      setTypingUsers((prev) => {
        if (isTyping) return prev.includes(who) ? prev : [...prev, who]
        return prev.filter((u) => u !== who)
      })
    }

    socket.on('room_history', onHistory)
    socket.on('new_message', onNewMessage)
    socket.on('presence_update', onPresence)
    socket.on('typing_update', onTyping)

    return () => {
      socket.emit('leave_room', { roomId: room._id })
      socket.off('room_history', onHistory)
      socket.off('new_message', onNewMessage)
      socket.off('presence_update', onPresence)
      socket.off('typing_update', onTyping)
      setMessages([])
      setTypingUsers([])
    }
  }, [room])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    getSocket().emit('send_message', { roomId: room._id, text })
    setText('')
    getSocket().emit('typing', { roomId: room._id, isTyping: false })
  }

  const handleChange = (e) => {
    setText(e.target.value)
    const socket = getSocket()
    socket.emit('typing', { roomId: room._id, isTyping: true })
    clearTimeout(typingTimeoutRef.current)
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { roomId: room._id, isTyping: false })
    }, 1500) // debounce: stop signaling "typing" 1.5s after last keystroke
  }

  if (!room) {
    return <div className="flex-1 flex items-center justify-center text-slate-500">Select a room to start chatting</div>
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-900">
      <div className="p-4 border-b border-slate-700 flex justify-between items-center">
        <h2 className="text-white font-semibold"># {room.name}</h2>
        <span className="text-xs text-slate-400">{online.length} online: {online.join(', ')}</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m) => (
          <div key={m._id} className={`flex ${m.senderUsername === username ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-xs px-3 py-2 rounded-xl text-sm
              ${m.senderUsername === username ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-100'}`}>
              {m.senderUsername !== username && (
                <p className="text-xs text-violet-300 mb-0.5">{m.senderUsername}</p>
              )}
              <p>{m.text}</p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {typingUsers.length > 0 && (
        <p className="px-4 text-xs text-slate-500 italic">{typingUsers.join(', ')} typing…</p>
      )}

      <form onSubmit={sendMessage} className="p-3 border-t border-slate-700 flex gap-2">
        <input
          value={text}
          onChange={handleChange}
          placeholder="Type a message…"
          className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-violet-500"
        />
        <button className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium">
          Send
        </button>
      </form>
    </div>
  )
}
