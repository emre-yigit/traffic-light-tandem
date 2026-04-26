import { Player } from '@/types'

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

export function matchPlayers(players: Player[]) {
  const groups: Record<string, Player[]> = { green: [], red: [], yellow: [] }
  players.forEach(p => groups[p.color].push(p))

  const matches: [Player, Player][] = []
  const unmatched: Player[] = []

  for (const color of ['green', 'red', 'yellow']) {
    const group = shuffle(groups[color])
    for (let i = 0; i < group.length - 1; i += 2) {
      matches.push([group[i], group[i + 1]])
    }
    if (group.length % 2 !== 0) {
      unmatched.push(group[group.length - 1])
    }
  }

  return { matches, unmatched }
}

export function generateMatchCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}
