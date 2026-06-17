import { useState } from 'react'
import api from './api'

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const res = await api.post(`/api/auth/${mode}`, { username, password })
      localStorage.setItem('token', res.data.token)
      onLogin(res.data.token, res.data.user)
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <form onSubmit={submit} className="w-full max-w-sm bg-slate-800 p-6 rounded-xl border border-slate-700 space-y-4">
        <h1 className="text-2xl font-bold text-white text-center">
          Chat<span className="text-violet-400">App</span>
        </h1>
        {error && <p className="text-rose-400 text-sm text-center">{error}</p>}
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-violet-500"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-violet-500"
        />
        <button type="submit" className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium">
          {mode === 'login' ? 'Log In' : 'Register'}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          className="w-full text-sm text-slate-400 hover:text-violet-400"
        >
          {mode === 'login' ? "Need an account? Register" : "Have an account? Log in"}
        </button>
      </form>
    </div>
  )
}
