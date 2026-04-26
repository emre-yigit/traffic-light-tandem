# 🚦 Traffic Light Tandem — Project Specification

## Overview

**Traffic Light Tandem** is a real-time web application designed for ESN (Erasmus Student Network) social events. Players join a shared room via a password, build a short profile, get automatically matched with someone wearing the same traffic light color, and then find that person in real life to complete a challenge and claim a reward.

The app runs entirely in the browser — no installation required. Players simply scan a QR code or open a link.

---

## Event Context

> *"Wear something green if you're single, red if you're taken, or yellow if it's complicated."*

The event theme is **Traffic Light**. The app reinforces this theme visually and mechanically — colors are the core of every interaction.

- 🟢 **Green** = Single
- 🔴 **Red** = Taken
- 🟡 **Yellow** = It's complicated

---

## Tech Stack

| Layer | Technology | Reason |
|---|---|---|
| Framework | **Next.js 14** (App Router) | Full-stack, API routes + SSR |
| Styling | **Tailwind CSS** | Rapid UI, easy theming |
| Components | **Shadcn/ui** | Accessible, unstyled-first |
| Database | **Supabase (PostgreSQL)** | Free tier, built-in realtime |
| Realtime | **Supabase Realtime** | WebSocket subscriptions, no polling |
| Auth | None (sessionless, localStorage) | Simple, no login friction |
| Deployment | **Vercel** | Native Next.js support, free tier |

**Total cost: $0** — Supabase free tier supports up to 200 concurrent connections (sufficient for ~100 players).

---

## Database Schema

### `rooms`
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
code        text UNIQUE NOT NULL          -- e.g. "esnpolimi"
status      text DEFAULT 'waiting'        -- waiting | active | finished
round       integer DEFAULT 0
created_at  timestamptz DEFAULT now()
```

### `players`
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
room_id       uuid REFERENCES rooms(id)
name          text NOT NULL
color         text NOT NULL               -- green | red | yellow
description   text NOT NULL              -- physical description, e.g. "tall, blue jacket, glasses"
country_code  text NOT NULL              -- ISO 3166-1 alpha-2, e.g. "IT", "TR"
match_code    text                       -- 4-digit code revealed after matching
is_creator    boolean DEFAULT false      -- room creator / ESN admin
created_at    timestamptz DEFAULT now()
```

### `matches`
```sql
id            uuid PRIMARY KEY DEFAULT gen_random_uuid()
room_id       uuid REFERENCES rooms(id)
round         integer NOT NULL
player1_id    uuid REFERENCES players(id)
player2_id    uuid REFERENCES players(id)
challenge_id  uuid REFERENCES challenges(id)
completed     boolean DEFAULT false
completed_at  timestamptz
created_at    timestamptz DEFAULT now()
```

### `challenges`
```sql
id    uuid PRIMARY KEY DEFAULT gen_random_uuid()
text  text NOT NULL
```

---

## Challenge Pool (Seed Data)

These challenges are shown to matched players. They should be fun, international-friendly, and icebreaker-style:

1. "Ask your match: what's the most surprising thing about living in this city?"
2. "Find out: what's one word in your match's language you think everyone should know?"
3. "Ask your match: what's the weirdest food they've ever tried?"
4. "Find out: if your match could live in any other country, which one and why?"
5. "Ask your match: what's their go-to karaoke song?"
6. "Find out: what's the funniest culture shock moment your match has experienced?"
7. "Ask your match: what's one thing they miss most from home?"
8. "Find out: what's a tradition from your match's country that they love?"
9. "Ask your match: what's the best piece of advice they've ever received?"
10. "Find out: if your match could have dinner with anyone (alive or dead), who would it be?"

---

## Application Flow

### 1. Landing Page (`/`)
- App name + brief description of how to play
- Two CTAs:
  - **"Join a Room"** → enter room password
  - **"Create a Room"** (ESN admin only, same page, toggle)

### 2. Profile Setup (`/join/[code]`)
- Player fills in:
  - **Name** (first name only)
  - **Traffic Light Color** — large tap targets: 🟢 🟡 🔴
  - **Physical Description** — text field, placeholder: *"e.g. tall, red hoodie, glasses"*
  - **Country** — searchable dropdown with flag emoji + country name
- On submit: player record created in Supabase, player `id` stored in `localStorage`

### 3. Lobby (`/room/[code]/lobby`)
- Shows:
  - Room code
  - Player count per color (e.g. 🟢 32 · 🟡 18 · 🔴 24)
  - Scrollable list of **all players**: abbreviated name (first name + last initial) + flag emoji only — no descriptions visible
  - "Waiting for the round to start..." state
- **Room creator sees additionally:**
  - "Start Round" button (only enabled if ≥ 2 players per color group)
  - Current round number
  - "End Event" button

### 4. Match View (`/room/[code]/round`)

**Matching logic (server-side, triggered by creator):**
- Group players by color
- Randomly shuffle each group
- Pair them up (if odd number in a group, one player gets a "waiting" state)
- For each pair: generate a unique 4-digit `match_code`, assign a random challenge, insert into `matches` table
- Supabase Realtime pushes updates to all connected clients

**Player view after matching:**
```
🎯 YOUR MATCH

Name:        Marco
Country:     🇮🇹 Italy  
Description: "tall, blue puffer jacket, curly hair"

Your challenge:
"Ask your match: what's the most surprising thing about living in this city?"

Your match code: 4821
```

- Both players in a pair receive the **same match code**
- Players go find each other in real life

**Odd player out:**
```
⏳ Hang tight!
There's an odd number of green players this round.
You'll be matched next round!
```

### 5. Code Verification (`/room/[code]/verify`)
- When two players find each other, either one opens this screen
- Input field: "Enter your match's code"
- Player enters the **other person's** match code
- System checks: do these two codes belong to the same match?
- If yes → success screen
- If no → error: "That code doesn't match. Keep looking! 👀"

**Why both codes?** Each player enters the OTHER person's code. This confirms physical presence — you can only know their code if you're standing next to them.

### 6. Success Screen (`/room/[code]/success`)
```
🎉 You matched!

Show this screen to the ESN team to claim your reward!

[Big animated trophy / confetti]

Round 1 complete ✓
```
- Full-screen, high visibility, meant to be shown to ESN staff
- ESN staff visually confirms and hands out the reward (shot, drink token, etc.)

### 7. Between Rounds (Lobby again)
- Completed players return to lobby with a "✓ Round N done" badge
- Creator starts the next round when ready
- Players who were unmatched are prioritized in next round's matching

---

## Room Creator Flow (ESN Admin)

The room creator has elevated controls. They access these from the lobby screen:

1. **Create room** → set a memorable password (e.g. `esnpolimi`)
2. **Share link/QR** → `https://yourapp.vercel.app/join/esnpolimi`
3. **Monitor lobby** → see player counts, wait for enough people
4. **Start Round** → triggers server-side matching
5. **Watch completions** → see how many pairs have completed in real time
6. **Start Next Round** → when ready, cycle repeats
7. **End Event** → closes the room

The creator is identified by their `is_creator: true` flag stored in their player record and confirmed via `localStorage`.

---

## Realtime Behavior (Supabase)

All clients subscribe to changes on:

| Table | Event | Effect |
|---|---|---|
| `rooms` | UPDATE | Round number changes, status changes → UI reacts |
| `players` | INSERT | New player appears in lobby list |
| `matches` | INSERT | Player receives their match data |
| `matches` | UPDATE | Completion status updates (for creator dashboard) |

Use `supabase.channel()` with `.on('postgres_changes', ...)` pattern.

---

## UI / Design Spec

### Theme
- **Dark background** (`#0a0a0a` or deep charcoal)
- Traffic light accent colors:
  - Green: `#22c55e`
  - Yellow: `#eab308`
  - Red: `#ef4444`
- Typography: bold, playful — suggest **Space Mono** or **DM Mono** for a neon/nightlife feel
- Heavy use of glow effects on the three colors
- Mobile-first: designed for 390px viewport, thumb-friendly tap targets (min 48px)

### Key UI States
- `waiting` — pulsing animation, muted colors
- `matched` — color burst, player's color glows
- `success` — full-screen confetti, large trophy emoji
- `unmatched` — greyed out, gentle pulse

---

## Key Technical Decisions

### No Authentication
- Players are identified by a UUID stored in `localStorage`
- On rejoin (tab refresh): check localStorage for existing player ID, re-fetch from Supabase
- No passwords, no emails — friction-free for a party context

### Match Code Generation
```typescript
// Server-side (Next.js API route)
const matchCode = Math.floor(1000 + Math.random() * 9000).toString() // e.g. "4821"
```
Both players in a pair share the same `match_code` stored in the `matches` table.

### Matching Algorithm
```typescript
function matchPlayers(players: Player[]) {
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
```

### Round Start (API Route)
`POST /api/rooms/[code]/start-round`
1. Verify caller is room creator (check `is_creator` on their player record)
2. Fetch all active players in room
3. Run matching algorithm
4. Generate a shared `match_code` per pair, assign a random challenge
5. Bulk insert into `matches` table
6. Increment `rooms.round` → triggers Supabase Realtime for all clients

### Code Verification (API Route)
`POST /api/matches/verify`
```typescript
// Request body
{ myCode: string, theirCode: string, playerId: string }

// Logic:
// 1. Find the match where (player1_id or player2_id) = playerId AND match_code = myCode
// 2. Find the other player in that match, check their match_code = theirCode
// 3. If both match → set matches.completed = true, return success
// 4. Else → return 400 error
```

---

## File Structure (Next.js App Router)

```
src/
├── app/
│   ├── page.tsx                          # Landing page (join or create)
│   ├── join/
│   │   └── [code]/
│   │       └── page.tsx                  # Profile setup
│   ├── room/
│   │   └── [code]/
│   │       ├── lobby/
│   │       │   └── page.tsx              # Lobby + creator controls
│   │       ├── round/
│   │       │   └── page.tsx              # Match view
│   │       ├── verify/
│   │       │   └── page.tsx              # Code entry screen
│   │       └── success/
│   │           └── page.tsx              # Win screen
│   └── api/
│       ├── rooms/
│       │   ├── create/
│       │   │   └── route.ts              # POST: create room
│       │   └── [code]/
│       │       └── start-round/
│       │           └── route.ts          # POST: trigger matching
│       └── matches/
│           └── verify/
│               └── route.ts              # POST: verify match codes
├── components/
│   ├── ColorPicker.tsx                   # Traffic light color selector
│   ├── CountrySelect.tsx                 # Searchable country + flag dropdown
│   ├── PlayerCard.tsx                    # Name + flag display in lobby
│   ├── MatchCard.tsx                     # Match details (name, flag, description, challenge)
│   ├── LobbyList.tsx                     # Scrollable player list
│   └── SuccessScreen.tsx                 # Full-screen win state with confetti
├── lib/
│   ├── supabase.ts                       # Supabase client (browser + server)
│   ├── matching.ts                       # Matching algorithm + shuffle
│   └── utils.ts                          # Helpers (country codes, code gen, etc.)
└── types/
    └── index.ts                          # Room, Player, Match, Challenge types
```

---

## TypeScript Types

```typescript
type Color = 'green' | 'red' | 'yellow'
type RoomStatus = 'waiting' | 'active' | 'finished'

interface Room {
  id: string
  code: string
  status: RoomStatus
  round: number
  created_at: string
}

interface Player {
  id: string
  room_id: string
  name: string
  color: Color
  description: string
  country_code: string
  match_code: string | null
  is_creator: boolean
  created_at: string
}

interface Match {
  id: string
  room_id: string
  round: number
  player1_id: string
  player2_id: string
  challenge_id: string
  match_code: string
  completed: boolean
  completed_at: string | null
  created_at: string
}

interface Challenge {
  id: string
  text: string
}
```

---

## Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

---

## Deployment Steps

### 1. Supabase Setup
- Create new project at [supabase.com](https://supabase.com)
- Run the SQL schema in the SQL editor (all 4 tables above)
- Seed the `challenges` table with the 10 challenges above
- Enable Realtime for tables: `rooms`, `players`, `matches`
  - In Supabase Dashboard → Database → Replication → enable for each table
- Copy Project URL and anon key

### 2. Vercel Deploy
- Push code to a GitHub repository
- Import repo at [vercel.com](https://vercel.com)
- Add the 3 environment variables
- Deploy → get public URL (e.g. `traffic-light-tandem.vercel.app`)

### 3. Event Day Checklist
- [ ] ESN admin opens app, clicks "Create a Room"
- [ ] Sets room code to something memorable: `esnpolimi`
- [ ] Prints or displays QR code linking to `https://traffic-light-tandem.vercel.app/join/esnpolimi`
- [ ] Waits for players to join lobby
- [ ] When ready, presses "Start Round"
- [ ] Players find their match, enter codes, show success screen
- [ ] ESN staff hands out reward
- [ ] Admin presses "Start Next Round" to repeat

---

## Out of Scope (Explicitly)

The following are intentionally excluded to keep the app simple and event-ready:

- User authentication / accounts
- Photo uploads
- Push notifications
- In-app chat between players
- Cross-color matching
- Persistent history across events
- Admin analytics dashboard

---

## Summary Table

| Feature | Decision |
|---|---|
| Platform | Web app (mobile browser, no install) |
| Language | English |
| Matching | Same color, automatic, random pairing |
| Profile | Name + color + description + country flag |
| Identity | localStorage UUID, no login required |
| Rounds | Creator-controlled, unlimited per session |
| Reward | Dual code verification → show screen to ESN staff |
| Challenge | One random icebreaker question per match |
| Realtime | Supabase WebSocket subscriptions |
| Deployment | Vercel + Supabase (both free tier) |
| Total Cost | $0 |
