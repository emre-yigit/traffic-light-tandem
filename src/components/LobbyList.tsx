import { Player } from '@/types'
import PlayerCard from './PlayerCard'

interface LobbyListProps {
  players: Player[]
}

export default function LobbyList({ players }: LobbyListProps) {
  const greenCount = players.filter(p => p.color === 'green').length
  const yellowCount = players.filter(p => p.color === 'yellow').length
  const redCount = players.filter(p => p.color === 'red').length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-4 text-sm font-medium">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500" /> {greenCount}
        </span>
        <span className="text-white/20">·</span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500" /> {yellowCount}
        </span>
        <span className="text-white/20">·</span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> {redCount}
        </span>
        <span className="text-white/20">·</span>
        <span className="text-white/50">{players.length} total</span>
      </div>

      <div className="max-h-[400px] overflow-y-auto rounded-xl bg-white/5 border border-white/10 divide-y divide-white/5">
        {players.map(player => (
          <PlayerCard key={player.id} player={player} />
        ))}
        {players.length === 0 && (
          <div className="p-6 text-center text-white/30 text-sm">
            No players yet. Share the room code!
          </div>
        )}
      </div>
    </div>
  )
}
