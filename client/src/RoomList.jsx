import { useState } from 'react'

export default function RoomList({ rooms, activeRoom, onSelect, onCreate }) {
  const [newRoom, setNewRoom] = useState('')

  const create = (e) => {
    e.preventDefault()
    if (!newRoom.trim()) return
    onCreate(newRoom.trim())
    setNewRoom('')
  }

  return (
    <div className="w-64 bg-slate-800 border-r border-slate-700 flex flex-col">
      <div className="p-4 border-b border-slate-700">
        <h2 className="text-white font-semibold">Rooms</h2>
      </div>
      <ul className="flex-1 overflow-y-auto">
        {rooms.map((room) => (
          <li key={room._id}>
            <button
              onClick={() => onSelect(room)}
              className={`w-full text-left px-4 py-2 text-sm transition-colors
                ${activeRoom?._id === room._id ? 'bg-violet-600 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
            >
              # {room.name}
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={create} className="p-3 border-t border-slate-700 flex gap-2">
        <input
          value={newRoom}
          onChange={(e) => setNewRoom(e.target.value)}
          placeholder="New room"
          className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none"
        />
        <button className="px-2 py-1 rounded bg-violet-600 text-white text-sm">+</button>
      </form>
    </div>
  )
}
