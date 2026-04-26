'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  const [mode, setMode] = useState<'join' | 'create'>('join')
  const [roomCode, setRoomCode] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const code = roomCode.toLowerCase().trim()
    if (!code) {
      setError('Please enter a room code')
      return
    }
    if (mode === 'create') {
      router.push(`/join/${code}?create=true`)
    } else {
      router.push(`/join/${code}`)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      {/* Traffic Light Header */}
      <div className="flex gap-3 mb-6">
        <div className="w-5 h-5 rounded-full bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.6)]" />
        <div className="w-5 h-5 rounded-full bg-yellow-500 shadow-[0_0_20px_rgba(234,179,8,0.6)]" />
        <div className="w-5 h-5 rounded-full bg-green-500 shadow-[0_0_20px_rgba(34,197,94,0.6)]" />
      </div>

      <h1 className="text-4xl font-bold text-center mb-2">
        Traffic Light Tandem
      </h1>
      <p className="text-white/50 text-center mb-8 max-w-sm">
        Get matched with someone wearing the same color. Find them, complete the challenge, claim your reward!
      </p>

      {/* Mode Toggle */}
      <div className="flex bg-white/5 rounded-xl p-1 mb-6 border border-white/10">
        <button
          onClick={() => { setMode('join'); setError('') }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            mode === 'join' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'
          }`}
        >
          Join a Room
        </button>
        <button
          onClick={() => { setMode('create'); setError('') }}
          className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
            mode === 'create' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'
          }`}
        >
          Create a Room
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div>
          <label className="block text-sm text-white/40 mb-2">
            {mode === 'join' ? 'Room Code' : 'Choose a Room Code'}
          </label>
          <input
            type="text"
            value={roomCode}
            onChange={e => { setRoomCode(e.target.value); setError('') }}
            placeholder="e.g. esnpolimi"
            className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-white/30 transition-colors"
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          className="w-full p-3 rounded-xl bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 text-white font-semibold hover:opacity-90 transition-opacity active:scale-[0.98]"
        >
          {mode === 'join' ? 'Join Room' : 'Create & Join'}
        </button>
      </form>

      <p className="text-white/20 text-xs mt-8">Made for ESN events</p>
    </div>
  )
}
