import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'
import { matchPlayers, generateMatchCode } from '@/lib/matching'

export async function POST(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
  const body = await request.json()
  const playerId = body.playerId || body.player_id
  const roundDurationSeconds = body.roundDurationSeconds || body.round_duration_seconds || null

  if (!playerId) {
    return NextResponse.json({ error: 'Missing playerId' }, { status: 400 })
  }

  const supabase = getServerSupabase()

  // Verify room exists
  const { data: room, error: roomError } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', params.code)
    .single()

  if (roomError || !room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 })
  }

  // Step 1: Check if the player exists at all
  const { data: player, error: playerError } = await supabase
    .from('players')
    .select('*')
    .eq('id', playerId)
    .single()

  if (playerError || !player) {
    return NextResponse.json(
      { error: `Player not found (id: ${playerId})` },
      { status: 404 }
    )
  }

  // Step 2: Check if the player belongs to this room
  if (player.room_id !== room.id) {
    return NextResponse.json(
      { error: 'Player does not belong to this room' },
      { status: 403 }
    )
  }

  // Step 3: Check if the player is the creator
  if (!player.is_creator) {
    return NextResponse.json(
      { error: 'Only the room creator can start a round' },
      { status: 403 }
    )
  }

  // Fetch all players in the room
  const { data: players, error: playersError } = await supabase
    .from('players')
    .select('*')
    .eq('room_id', room.id)

  if (playersError || !players) {
    return NextResponse.json({ error: 'Could not fetch players' }, { status: 500 })
  }

  // Get random challenges
  const { data: challenges } = await supabase
    .from('challenges')
    .select('*')

  if (!challenges || challenges.length === 0) {
    return NextResponse.json({ error: 'No challenges found' }, { status: 500 })
  }

  const newRound = room.round + 1

  // Run matching
  const { matches, unmatched } = matchPlayers(players)

  // Reset all player match codes
  await supabase
    .from('players')
    .update({ match_code: null })
    .eq('room_id', room.id)

  // Create matches and assign unique codes per player
  for (const [p1, p2] of matches) {
    const p1Code = generateMatchCode()
    let p2Code = generateMatchCode()
    // Ensure the two codes are different
    while (p2Code === p1Code) {
      p2Code = generateMatchCode()
    }
    const challenge = challenges[Math.floor(Math.random() * challenges.length)]

    // Set each player's own unique code
    await supabase
      .from('players')
      .update({ match_code: p1Code })
      .eq('id', p1.id)

    await supabase
      .from('players')
      .update({ match_code: p2Code })
      .eq('id', p2.id)

    // Insert match record with both codes
    await supabase
      .from('matches')
      .insert({
        room_id: room.id,
        round: newRound,
        player1_id: p1.id,
        player2_id: p2.id,
        challenge_id: challenge.id,
        player1_code: p1Code,
        player2_code: p2Code,
      })
  }

  // Update room round, status, and timer
  await supabase
    .from('rooms')
    .update({
      round: newRound,
      status: 'active',
      round_duration_seconds: roundDurationSeconds,
      round_started_at: new Date().toISOString(),
    })
    .eq('id', room.id)

  return NextResponse.json({
    round: newRound,
    matchCount: matches.length,
    unmatchedCount: unmatched.length,
  })
  } catch (err) {
    return NextResponse.json(
      { error: `Server error: ${err instanceof Error ? err.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
