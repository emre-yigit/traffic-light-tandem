'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Player, Challenge } from '@/types'
import MatchCard from '@/components/MatchCard'
import CountdownTimer from '@/components/CountdownTimer'

export default function RoundPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const [partner, setPartner] = useState<Player | null>(null)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [matchCode, setMatchCode] = useState<string | null>(null)
  const [matchId, setMatchId] = useState<string | null>(null)
  const [matchRound, setMatchRound] = useState<number | null>(null)
  const [roomId, setRoomId] = useState<string | null>(null)
  const [unmatched, setUnmatched] = useState(false)
  const [loading, setLoading] = useState(true)
  const [playerColor, setPlayerColor] = useState<string>('green')
  const [roundStartedAt, setRoundStartedAt] = useState<string | null>(null)
  const [roundDurationSeconds, setRoundDurationSeconds] = useState<number | null>(null)

  // Increment this to force a fresh re-fetch (e.g. when a new round starts)
  const [fetchKey, setFetchKey] = useState(0)

  // Prevent double-redirect from Realtime + polling racing
  const hasRedirected = useRef(false)

  const goToSuccess = useCallback((round: number) => {
    if (hasRedirected.current) return
    hasRedirected.current = true
    localStorage.setItem('completedRound', round.toString())
    router.push(`/room/${params.code}/success`)
  }, [router, params.code])

  const fetchMatch = useCallback(async () => {
    const playerId = localStorage.getItem('playerId')
    if (!playerId) {
      router.push('/')
      return
    }

    // Reset state for fresh fetch
    setPartner(null)
    setChallenge(null)
    setMatchCode(null)
    setMatchId(null)
    setMatchRound(null)
    setUnmatched(false)
    setLoading(true)
    hasRedirected.current = false

    // Get current player (fresh from DB, not cached)
    const { data: me } = await supabase
      .from('players')
      .select('*')
      .eq('id', playerId)
      .single()

    if (!me) {
      router.push('/')
      return
    }

    setPlayerColor(me.color)
    setRoomId(me.room_id)

    // Fetch room for timer info
    const { data: roomData } = await supabase
      .from('rooms')
      .select('round_started_at, round_duration_seconds')
      .eq('id', me.room_id)
      .single()

    if (roomData) {
      setRoundStartedAt(roomData.round_started_at)
      setRoundDurationSeconds(roomData.round_duration_seconds)
    }

    if (!me.match_code) {
      setUnmatched(true)
      setLoading(false)
      return
    }

    // This player's own code (what they show to their partner)
    setMatchCode(me.match_code)

    // Find the most recent match for this player
    const { data: matchData } = await supabase
      .from('matches')
      .select('*')
      .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!matchData) {
      setUnmatched(true)
      setLoading(false)
      return
    }

    // If match is already completed, go straight to success
    if (matchData.completed) {
      goToSuccess(matchData.round)
      return
    }

    console.log('[Round] Match loaded:', matchData.id, '| round:', matchData.round, '| completed:', matchData.completed)
    setMatchId(matchData.id)
    setMatchRound(matchData.round)

    // Get partner
    const partnerId = matchData.player1_id === playerId
      ? matchData.player2_id
      : matchData.player1_id

    const { data: partnerData } = await supabase
      .from('players')
      .select('*')
      .eq('id', partnerId)
      .single()

    // Get challenge
    const { data: challengeData } = await supabase
      .from('challenges')
      .select('*')
      .eq('id', matchData.challenge_id)
      .single()

    if (partnerData) setPartner(partnerData)
    if (challengeData) setChallenge(challengeData)
    setLoading(false)
  }, [router, params.code, goToSuccess])

  // Fetch on mount and whenever fetchKey changes (new round triggers this)
  useEffect(() => {
    fetchMatch()
  }, [fetchMatch, fetchKey])

  // Realtime: listen for match completion (partner verified) → redirect to success
  // NOTE: Supabase Realtime must be enabled for the `matches` table.
  //   Supabase Dashboard → Database → Replication → ensure `matches` is toggled ON.
  //   The schema SQL includes: ALTER PUBLICATION supabase_realtime ADD TABLE matches;
  useEffect(() => {
    if (!matchId) return

    const channelName = `match-completion-${matchId}`
    console.log('[Realtime] Subscribing to match completion:', channelName, '| filter: id=eq.' + matchId)

    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'matches',
        filter: `id=eq.${matchId}`,
      }, (payload) => {
        console.log('[Realtime] Match UPDATE event received:', payload.new)
        const updated = payload.new as { completed: boolean; round: number }
        if (updated.completed) {
          console.log('[Realtime] Match completed! Redirecting to success.')
          goToSuccess(updated.round)
        }
      })
      .subscribe((status) => {
        console.log('[Realtime] Channel status:', status, '| channel:', channelName)
      })

    return () => {
      console.log('[Realtime] Unsubscribing from:', channelName)
      supabase.removeChannel(channel)
    }
  }, [matchId, goToSuccess])

  // Polling fallback: check every 3s if match was completed
  // This guarantees Player B sees success even if Realtime is down or misconfigured
  useEffect(() => {
    if (!matchId) return

    console.log('[Polling] Starting 3s poll for match:', matchId)

    const interval = setInterval(async () => {
      const { data } = await supabase
        .from('matches')
        .select('completed, round')
        .eq('id', matchId)
        .single()

      if (data?.completed) {
        console.log('[Polling] Match completed detected! Redirecting to success.')
        goToSuccess(data.round)
      }
    }, 3000)

    return () => {
      console.log('[Polling] Clearing poll for match:', matchId)
      clearInterval(interval)
    }
  }, [matchId, goToSuccess])

  // Realtime: listen for room changes (new round or event end)
  useEffect(() => {
    if (!roomId) return

    const channel = supabase
      .channel(`round-watch-${roomId}-${matchRound ?? 0}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'rooms',
        filter: `id=eq.${roomId}`,
      }, (payload) => {
        const updated = payload.new as { round: number; status: string }
        if (updated.status === 'finished') {
          router.push('/')
          return
        }
        // New round started — re-fetch fresh match data
        if (matchRound && updated.round > matchRound) {
          setFetchKey(prev => prev + 1)
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, matchRound, params.code, router])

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

  if (unmatched) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <div className="text-6xl mb-6">⏳</div>
        <h1 className="text-2xl font-bold text-white mb-3">Hang tight!</h1>
        <p className="text-white/50 max-w-xs">
          There&apos;s an odd number of {playerColor} players this round.
          You&apos;ll be matched next round!
        </p>
        <button
          onClick={() => router.push(`/room/${params.code}/lobby`)}
          className="mt-8 px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:bg-white/10 transition-colors"
        >
          Back to Lobby
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 pt-10">
      <div className="max-w-sm mx-auto space-y-6">
        {/* Countdown timer */}
        {roundStartedAt && roundDurationSeconds && (
          <CountdownTimer
            roundStartedAt={roundStartedAt}
            roundDurationSeconds={roundDurationSeconds}
            onExpired={() => router.push(`/room/${params.code}/lobby`)}
          />
        )}
        {partner && challenge && matchCode && (
          <>
            <MatchCard partner={partner} challenge={challenge} matchCode={matchCode} />
            <p className="text-center text-white/30 text-xs">
              Find your match and ask for their code to verify!
            </p>
            <button
              onClick={() => router.push(`/room/${params.code}/verify`)}
              className="w-full p-3 rounded-xl bg-white/10 border border-white/10 text-white font-medium hover:bg-white/20 transition-colors"
            >
              I found my match! Verify →
            </button>
            <button
              onClick={() => router.push(`/room/${params.code}/lobby`)}
              className="w-full p-3 rounded-xl text-white/30 hover:text-white/50 transition-colors text-sm"
            >
              ← Back to Lobby
            </button>
          </>
        )}
      </div>
    </div>
  )
}
