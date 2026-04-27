'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Player, Room, Color } from '@/types'
import LobbyList from '@/components/LobbyList'
import QRCodeModal from '@/components/QRCodeModal'
import CountdownTimer from '@/components/CountdownTimer'
import DurationSelector from '@/components/DurationSelector'

const colorBg: Record<Color, string> = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
}
const colorHoverBg: Record<Color, string> = {
  green: 'hover:bg-green-600',
  yellow: 'hover:bg-yellow-600',
  red: 'hover:bg-red-600',
}
const colorGlow: Record<Color, string> = {
  green: 'shadow-[0_0_20px_rgba(34,197,94,0.4)]',
  yellow: 'shadow-[0_0_20px_rgba(234,179,8,0.4)]',
  red: 'shadow-[0_0_20px_rgba(239,68,68,0.4)]',
}

export default function LobbyPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [isCreator, setIsCreator] = useState(false)
  const [loading, setLoading] = useState(true)
  const [starting, setStarting] = useState(false)
  const [completedRounds, setCompletedRounds] = useState<number[]>([])
  const [playerId, setPlayerId] = useState<string | null>(null)

  // Round completion stats (for creator)
  const [roundMatchCount, setRoundMatchCount] = useState(0)
  const [roundCompletedCount, setRoundCompletedCount] = useState(0)

  // Active incomplete match for "View Your Match" button
  const [hasActiveMatch, setHasActiveMatch] = useState(false)
  const [myColor, setMyColor] = useState<Color>('green')
  const [showQR, setShowQR] = useState(false)
  const [roundDuration, setRoundDuration] = useState<number | null>(null)

  // Read playerId from localStorage after mount
  useEffect(() => {
    const stored = localStorage.getItem('playerId')
    setPlayerId(stored)
  }, [])

  const fetchData = useCallback(async () => {
    if (!playerId) return

    // Fetch room
    const { data: roomData } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', params.code)
      .single()

    if (!roomData) {
      router.push('/')
      return
    }

    setRoom(roomData)

    // Fetch players
    const { data: playersData } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomData.id)
      .order('created_at', { ascending: true })

    if (playersData) {
      setPlayers(playersData)
      const me = playersData.find(p => p.id === playerId)
      if (me?.is_creator) setIsCreator(true)
      if (me?.color) setMyColor(me.color as Color)
    }

    // Check completed rounds for current player
    const { data: completedMatches } = await supabase
      .from('matches')
      .select('round')
      .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
      .eq('completed', true)

    if (completedMatches) {
      setCompletedRounds(completedMatches.map(m => m.round))
    }

    // If there's an active round, fetch completion stats
    if (roomData.round > 0) {
      const { data: roundMatches } = await supabase
        .from('matches')
        .select('id, completed')
        .eq('room_id', roomData.id)
        .eq('round', roomData.round)

      if (roundMatches) {
        setRoundMatchCount(roundMatches.length)
        setRoundCompletedCount(roundMatches.filter(m => m.completed).length)
      }

      // Check if this player has an active incomplete match in the current round
      const { data: activeMatch } = await supabase
        .from('matches')
        .select('id')
        .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
        .eq('round', roomData.round)
        .eq('completed', false)
        .limit(1)

      setHasActiveMatch(!!activeMatch && activeMatch.length > 0)
    } else {
      setHasActiveMatch(false)
    }

    setLoading(false)
  }, [params.code, playerId, router])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Realtime subscriptions
  useEffect(() => {
    if (!room) return

    const channel = supabase
      .channel(`lobby-${room.id}-${room.round}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${room.id}`,
      }, (payload) => {
        const updated = payload.new as Room
        setRoom(updated)
        if (updated.status === 'finished') {
          router.push('/')
          return
        }
        // If a new round started, redirect matched players to round view
        if (updated.status === 'active' && updated.round > (room?.round ?? 0)) {
          router.push(`/room/${params.code}/round`)
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'players',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        setPlayers(prev => [...prev, payload.new as Player])
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'matches',
        filter: `room_id=eq.${room.id}`,
      }, (payload) => {
        // Update completion count in real time
        const updated = payload.new as { completed: boolean; round: number }
        if (updated.completed && updated.round === room.round) {
          setRoundCompletedCount(prev => prev + 1)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room?.id, room?.round, params.code, router])

  const handleStartRound = async () => {
    if (!playerId) return
    setStarting(true)

    try {
      const res = await fetch(`/api/rooms/${params.code}/start-round`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, roundDurationSeconds: roundDuration }),
      })

      if (res.ok) {
        router.push(`/room/${params.code}/round`)
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to start round')
      }
    } catch {
      alert('Network error')
    } finally {
      setStarting(false)
    }
  }

  const handleEndEvent = async () => {
    if (!playerId || !confirm('Are you sure you want to end this event?')) return

    await fetch(`/api/rooms/${params.code}/end`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId }),
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500 animate-bounce [animation-delay:0ms]" />
          <div className="w-3 h-3 rounded-full bg-yellow-500 animate-bounce [animation-delay:150ms]" />
          <div className="w-3 h-3 rounded-full bg-red-500 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    )
  }

  const hasPlayedRound = room && room.round > 0

  return (
    <div className="min-h-screen p-6 pt-10">
      <div className="max-w-sm mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-1">Lobby</h1>
          <p className="text-white/40 font-mono text-sm">/{params.code}</p>
          {hasPlayedRound && (
            <p className="text-white/30 text-xs mt-1">Round {room.round}</p>
          )}
        </div>

        {/* Countdown timer */}
        {room && room.round_started_at && room.round_duration_seconds && (
          <CountdownTimer
            roundStartedAt={room.round_started_at}
            roundDurationSeconds={room.round_duration_seconds}
            onExpired={() => {
              // Timer expired — just stay on lobby, timer shows "Time's up!"
            }}
          />
        )}

        {/* QR Code button */}
        <button
          onClick={() => setShowQR(true)}
          className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 transition-colors text-sm flex items-center justify-center gap-2"
        >
          <span className="text-lg">📱</span> Show QR Code to Invite
        </button>

        {/* QR Code Modal */}
        {showQR && (
          <QRCodeModal roomCode={params.code} onClose={() => setShowQR(false)} />
        )}

        {/* Completed rounds badges */}
        {completedRounds.length > 0 && (
          <div className="flex flex-wrap gap-2 justify-center">
            {completedRounds.map(r => (
              <span key={r} className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
                ✓ Round {r} done
              </span>
            ))}
          </div>
        )}

        {/* "View Your Match" button for players with an active incomplete match */}
        {hasActiveMatch && (
          <button
            onClick={() => router.push(`/room/${params.code}/round`)}
            className={`w-full p-4 rounded-xl ${colorBg[myColor]} ${colorHoverBg[myColor]} ${colorGlow[myColor]} text-white font-semibold transition-all active:scale-[0.98] flex items-center justify-center gap-2`}
          >
            View Your Match 🎯
          </button>
        )}

        {/* Status message */}
        {!hasActiveMatch && (
          <div className="text-center">
            {!hasPlayedRound ? (
              <p className="text-white/40 text-sm animate-glow-pulse">
                Waiting for the first round to start...
              </p>
            ) : (
              <p className="text-white/40 text-sm">
                Round {room.round} in progress — waiting for next round
              </p>
            )}
          </div>
        )}

        {/* Round completion stats (visible to creator) */}
        {isCreator && hasPlayedRound && roundMatchCount > 0 && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
            <p className="text-xs uppercase tracking-widest text-white/40 mb-2">Round {room.round} Progress</p>
            <p className="text-2xl font-bold text-white">
              {roundCompletedCount} / {roundMatchCount}
            </p>
            <p className="text-xs text-white/30 mt-1">pairs completed</p>
          </div>
        )}

        {/* Player list */}
        <LobbyList players={players} />

        {/* Creator controls */}
        {isCreator && (
          <div className="space-y-3 pt-4 border-t border-white/10">
            <p className="text-xs text-white/30 text-center uppercase tracking-widest">Admin Controls</p>
            <div>
              <label className="block text-xs text-white/30 mb-2">Round Duration</label>
              <DurationSelector value={roundDuration} onChange={setRoundDuration} />
            </div>
            <button
              onClick={handleStartRound}
              disabled={starting || players.length < 2}
              className="w-full p-3 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {starting ? 'Starting...' : `Start Round ${(room?.round ?? 0) + 1}`}
            </button>
            <button
              onClick={handleEndEvent}
              className="w-full p-3 rounded-xl bg-white/5 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/10 transition-colors"
            >
              End Event
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
