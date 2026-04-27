import { NextRequest, NextResponse } from 'next/server'
import { getServerSupabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    // Accept both "name" and "playerName" for backwards compat
    const code = body.code || body.roomCode
    const name = body.name || body.playerName || body.creatorName
    const { color, description } = body
    const countryCode = body.countryCode || body.country_code
    const genderPreference = body.genderPreference || body.gender_preference || ['men', 'women']

    if (!code || !name || !color || !description || !countryCode) {
      return NextResponse.json(
        { error: 'Missing required fields', expected: 'code, name, color, description, countryCode' },
        { status: 400 }
      )
    }

    const supabase = getServerSupabase()

    // Check if room code already exists
    const { data: existing } = await supabase
      .from('rooms')
      .select('id')
      .eq('code', code.toLowerCase().trim())
      .single()

    if (existing) {
      return NextResponse.json({ error: 'Room code already taken' }, { status: 409 })
    }

    // Create room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({ code: code.toLowerCase().trim() })
      .select()
      .single()

    if (roomError) {
      return NextResponse.json({ error: `Failed to create room: ${roomError.message}` }, { status: 500 })
    }

    // Create the creator player
    const { data: player, error: playerError } = await supabase
      .from('players')
      .insert({
        room_id: room.id,
        name,
        color,
        description,
        country_code: countryCode,
        gender_preference: genderPreference,
        is_creator: true,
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
