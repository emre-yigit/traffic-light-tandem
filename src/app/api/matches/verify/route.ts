import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const playerId = body.playerId || body.player_id
    const theirCode = body.theirCode || body.their_code

    if (!playerId || !theirCode) {
      return NextResponse.json(
        { error: 'Missing required fields', expected: 'playerId, theirCode' },
        { status: 400 }
      )
    }

    const supabase = getServerSupabase()

    // Find the most recent match where this player is involved
    const { data: match, error: matchError } = await supabase
      .from('matches')
      .select('*')
      .or(`player1_id.eq.${playerId},player2_id.eq.${playerId}`)
      .eq('completed', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (matchError || !match) {
      return NextResponse.json({ error: 'No active match found for this player' }, { status: 404 })
    }

    // Determine which player is which and get the partner's code
    const isPlayer1 = match.player1_id === playerId
    const partnerCode = isPlayer1 ? match.player2_code : match.player1_code

    // Verify: the code entered must be the PARTNER's code
    if (partnerCode !== theirCode) {
      return NextResponse.json(
        { error: "That code doesn't match. Keep looking! 👀" },
        { status: 400 }
      )
    }

    // Mark as completed
    await supabase
      .from('matches')
      .update({ completed: true, completed_at: new Date().toISOString() })
      .eq('id', match.id)

    return NextResponse.json({ success: true, round: match.round })
  } catch (err) {
    return NextResponse.json(
      { error: `Server error: ${err instanceof Error ? err.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
