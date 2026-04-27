import { Player } from '@/types'

function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

/** Check if player A's gender preference includes a preference that matches player B */
function prefers(a: Player, b: Player): boolean {
  // gender_preference is an array like ['men'], ['women'], or ['men','women']
  // We treat it as: if both are in the array, the player is open to anyone
  // For matching: we don't know actual genders, only preferences.
  // A "mutual preference match" means both players' preference arrays overlap
  // (they share at least one common preference value).
  const aPref = a.gender_preference || ['men', 'women']
  const bPref = b.gender_preference || ['men', 'women']
  return aPref.some(p => bPref.includes(p))
}

/** Check if preferences are mutual (both have overlapping preferences) */
function mutualPreference(a: Player, b: Player): boolean {
  return prefers(a, b)
}

/** Check if at least one player is flexible (selected both) */
function hasFlexible(a: Player, b: Player): boolean {
  const aPref = a.gender_preference || ['men', 'women']
  const bPref = b.gender_preference || ['men', 'women']
  return aPref.length === 2 || bPref.length === 2
}

export function matchPlayers(players: Player[]) {
  const matched = new Set<string>()
  const matches: [Player, Player][] = []

  const shuffled = shuffle(players)

  // Helper to find best match for a player from remaining pool
  function tryMatch(
    pool: Player[],
    filterFn: (a: Player, b: Player) => boolean
  ): void {
    for (let i = 0; i < pool.length; i++) {
      if (matched.has(pool[i].id)) continue
      for (let j = i + 1; j < pool.length; j++) {
        if (matched.has(pool[j].id)) continue
        if (filterFn(pool[i], pool[j])) {
          matches.push([pool[i], pool[j]])
          matched.add(pool[i].id)
          matched.add(pool[j].id)
          break
        }
      }
    }
  }

  // Priority 1: Same color + mutual preference match
  const colorGroups: Record<string, Player[]> = { green: [], red: [], yellow: [] }
  shuffled.forEach(p => {
    if (colorGroups[p.color]) colorGroups[p.color].push(p)
  })

  for (const color of ['green', 'red', 'yellow']) {
    tryMatch(colorGroups[color], (a, b) => mutualPreference(a, b))
  }

  // Priority 2: Same color + one-sided or flexible match
  for (const color of ['green', 'red', 'yellow']) {
    tryMatch(colorGroups[color], (a, b) => hasFlexible(a, b))
  }

  // Priority 3: Cross color + gender preference overlap
  const remaining = shuffled.filter(p => !matched.has(p.id))
  tryMatch(remaining, (a, b) => mutualPreference(a, b))

  // Priority 4: Last resort — anyone remaining
  const lastResort = shuffled.filter(p => !matched.has(p.id))
  for (let i = 0; i < lastResort.length - 1; i += 2) {
    matches.push([lastResort[i], lastResort[i + 1]])
    matched.add(lastResort[i].id)
    matched.add(lastResort[i + 1].id)
  }

  const unmatched = shuffled.filter(p => !matched.has(p.id))

  return { matches, unmatched }
}

export function generateMatchCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString()
}
