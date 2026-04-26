import { Player } from '@/types'
import { getFlagEmoji } from '@/lib/countries'

interface PlayerCardProps {
  player: Player
}

const colorDot: Record<string, string> = {
  green: 'bg-green-500',
  yellow: 'bg-yellow-500',
  red: 'bg-red-500',
}

export default function PlayerCard({ player }: PlayerCardProps) {
  return (
    <div className="flex items-center gap-3 p-2 rounded-lg">
      <div className={`w-3 h-3 rounded-full ${colorDot[player.color]}`} />
      <span className="text-lg">{getFlagEmoji(player.country_code)}</span>
      <span className="text-white/80 text-sm font-medium">{player.name}</span>
    </div>
  )
}
