'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import ColorPicker from '@/components/ColorPicker'
import CountrySelect from '@/components/CountrySelect'
import GenderPreferencePicker from '@/components/GenderPreferencePicker'
import { Color, GenderPreference } from '@/types'

export default function JoinPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const isCreate = searchParams.get('create') === 'true'

  const [name, setName] = useState('')
  const [color, setColor] = useState<Color | null>(null)
  const [description, setDescription] = useState('')
  const [countryCode, setCountryCode] = useState<string | null>(null)
  const [genderPreference, setGenderPreference] = useState<GenderPreference[]>(['men', 'women'])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !color || !description.trim() || !countryCode) {
      setError('Please fill in all fields')
      return
    }
    if (genderPreference.length === 0) {
      setError('Please select at least one preference')
      return
    }

    setLoading(true)
    setError('')

    try {
      let res: Response

      if (isCreate) {
        res = await fetch('/api/rooms/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: params.code,
            name: name.trim(),
            color,
            description: description.trim(),
            countryCode,
            genderPreference,
          }),
        })
      } else {
        res = await fetch(`/api/rooms/${params.code}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            color,
            description: description.trim(),
            countryCode,
            genderPreference,
          }),
        })
      }

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Something went wrong')
        setLoading(false)
        return
      }

      // Store player ID in localStorage
      localStorage.setItem('playerId', data.player.id)
      localStorage.setItem('roomCode', params.code)

      router.push(`/room/${params.code}/lobby`)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center p-6 pt-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold mb-1">
            {isCreate ? 'Create Room' : 'Join Room'}
          </h1>
          <p className="text-white/40 font-mono text-sm">/{params.code}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name */}
          <div>
            <label className="block text-sm text-white/40 mb-2">Your Name</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="First name"
              className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-white/30 transition-colors"
              maxLength={30}
            />
          </div>

          {/* Color Picker */}
          <div>
            <label className="block text-sm text-white/40 mb-2">Your Color</label>
            <ColorPicker selected={color} onChange={setColor} />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm text-white/40 mb-2">Physical Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="e.g. tall, red hoodie, glasses"
              className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/20 outline-none focus:border-white/30 transition-colors"
              maxLength={100}
            />
          </div>

          {/* Gender Preference */}
          <div>
            <label className="block text-sm text-white/40 mb-1">Who do you want to be matched with?</label>
            <p className="text-xs text-white/25 mb-2">Choose one or both</p>
            <GenderPreferencePicker selected={genderPreference} onChange={setGenderPreference} />
          </div>

          {/* Country */}
          <div>
            <label className="block text-sm text-white/40 mb-2">Country</label>
            <CountrySelect selected={countryCode} onChange={setCountryCode} />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full p-3 rounded-xl bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 text-white font-semibold hover:opacity-90 transition-opacity active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? 'Joining...' : (isCreate ? 'Create & Enter' : 'Enter Room')}
          </button>
        </form>
      </div>
    </div>
  )
}
