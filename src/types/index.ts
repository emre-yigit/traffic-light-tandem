export type Color = 'green' | 'red' | 'yellow'
export type RoomStatus = 'waiting' | 'active' | 'finished'

export interface Room {
  id: string
  code: string
  status: RoomStatus
  round: number
  round_duration_seconds: number | null
  round_started_at: string | null
  created_at: string
}

export type GenderPreference = 'men' | 'women'

export interface Player {
  id: string
  room_id: string
  name: string
  color: Color
  description: string
  country_code: string
  gender_preference: GenderPreference[]
  match_code: string | null
  is_creator: boolean
  created_at: string
}

export interface Match {
  id: string
  room_id: string
  round: number
  player1_id: string
  player2_id: string
  challenge_id: string
  player1_code: string
  player2_code: string
  completed: boolean
  completed_at: string | null
  created_at: string
}

export interface Challenge {
  id: string
  text: string
}

export interface MatchWithDetails extends Match {
  challenge: Challenge
  partner: Player
}
