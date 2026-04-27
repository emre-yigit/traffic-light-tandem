'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import CountdownTimer from '@/components/CountdownTimer'

export default function VerifyPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const [theirCode, setTheirCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [roundStartedAt, setRoundStartedAt] = useState<string | null>(null)
  const [roundDurationSeconds, setRoundDurationSeconds] = useState<number | null>(null)

  // Fetch room timer info
  useEffect(() => {
    async function fetchRoom() {
      const { data: room } = await supabase
        .from('rooms')
        .select('round_started_at, round_duration_seconds')
        .eq('code', params.code)
        .single()
      if (room) {
        setRoundStartedAt(room.round_started_at)
        setRoundDurationSeconds(room.round_duration_seconds)
      }
    }
    fetchRoom()
  }, [params.code])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    const playerId = localStorage.getItem('playerId')
    if (!playerId) {
      router.push('/')
      return
    }

    if (theirCode.length !== 4) {
      setError('Please enter a 4-digit code')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/matches/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, theirCode }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Verification failed')
        setLoading(false)
        return
      }

      // Store the round for the success page
      localStorage.setItem('completedRound', data.round.toString())
      router.push(`/room/${params.code}/success`)
    } catch {
      setError('Network error. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6">
        {/* Countdown timer */}
        {roundStartedAt && roundDurationSeconds && (
          <CountdownTimer
            roundStartedAt={roundStartedAt}
            roundDurationSeconds={roundDurationSeconds}
            onExpired={() => router.push(`/room/${params.code}/lobby`)}
          />
        )}
        <div className="text-center">
          <div className="text-5xl mb-4">🔍</div>
          <h1 className="text-2xl font-bold mb-2">Verify Your Match</h1>
          <p className="text-white/40 text-sm">
            Ask your match to show you their code, then enter it below.
          </p>
        </div>

        <form onSubmit={handleVerify} className="space-y-4">
          <div>
            <label className="block text-sm text-white/40 mb-2">Their Match Code</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={theirCode}
              onChange={e => {
                setTheirCode(e.target.value.replace(/\D/g, ''))
                setError('')
              }}
              placeholder="4-digit code"
              className="w-full p-4 rounded-xl bg-white/5 border border-white/10 text-white text-center text-3xl font-mono tracking-[0.5em] placeholder-white/20 outline-none focus:border-white/30 transition-colors"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || theirCode.length !== 4}
            className="w-full p-3 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors disabled:opacity-50"
          >
            {loading ? 'Verifying...' : 'Verify Match'}
          </button>
        </form>

        <button
          onClick={() => router.push(`/room/${params.code}/round`)}
          className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white/40 hover:text-white/60 transition-colors text-sm"
        >
          ← Back to match details
        </button>
      </div>
    </div>
  )
}
