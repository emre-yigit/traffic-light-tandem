import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

export async function POST(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const body = await request.json()
    const playerId = body.playerId || body.player_id

    if (!playerId) {
      return NextResponse.json({ error: 'Missing playerId' }, { status: 400 })
    }

    const supabase = getServerSupabase()

    const { data: room } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', params.code)
      .single()

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    const { data: caller } = await supabase
      .from('players')
      .select('*')
      .eq('id', playerId)
      .eq('room_id', room.id)
      .eq('is_creator', true)
      .single()

    if (!caller) {
      return NextResponse.json({ error: 'Only the room creator can end the event' }, { status: 403 })
    }

    await supabase
      .from('rooms')
      .update({ status: 'finished' })
      .eq('id', room.id)

    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json(
      { error: `Server error: ${err instanceof Error ? err.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
