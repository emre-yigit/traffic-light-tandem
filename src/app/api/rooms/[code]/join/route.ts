import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

export async function POST(
  request: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const body = await request.json()
    const name = body.name || body.playerName
    const { color, description } = body
    const countryCode = body.countryCode || body.country_code
    const genderPreference = body.genderPreference || body.gender_preference || ['men', 'women']

    if (!name || !color || !description || !countryCode) {
      return NextResponse.json(
        { error: 'Missing required fields', expected: 'name, color, description, countryCode' },
        { status: 400 }
      )
    }

    const supabase = getServerSupabase()

    // Find room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('*')
      .eq('code', params.code)
      .single()

    if (roomError || !room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    if (room.status === 'finished') {
      return NextResponse.json({ error: 'This room has ended' }, { status: 400 })
    }

    // Create player
    const { data: player, error: playerError } = await supabase
      .from('players')
      .insert({
        room_id: room.id,
        name,
        color,
        description,
        country_code: countryCode,
        gender_preference: genderPreference,
      })
      .select()
      .single()

    if (playerError) {
      return NextResponse.json({ error: `Failed to create player: ${playerError.message}` }, { status: 500 })
    }

    return NextResponse.json({ room, player })
  } catch (err) {
    return NextResponse.json(
      { error: `Server error: ${err instanceof Error ? err.message : 'Unknown error'}` },
      { status: 500 }
    )
  }
}
