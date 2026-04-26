import { Player, Challenge } from '@/types'
import { getCountryByCode } from '@/lib/countries'

interface MatchCardProps {
  partner: Player
  challenge: Challenge
  matchCode: string
}

const colorGlow: Record<string, string> = {
  green: 'shadow-[0_0_40px_rgba(34,197,94,0.3)]',
  yellow: 'shadow-[0_0_40px_rgba(234,179,8,0.3)]',
  red: 'shadow-[0_0_40px_rgba(239,68,68,0.3)]',
}

const colorBorder: Record<string, string> = {
  green: 'border-green-500/50',
  yellow: 'border-yellow-500/50',
  red: 'border-red-500/50',
}

export default function MatchCard({ partner, challenge, matchCode }: MatchCardProps) {
  const country = getCountryByCode(partner.country_code)

  return (
    <div className={`rounded-2xl border ${colorBorder[partner.color]} ${colorGlow[partner.color]} bg-white/5 p-6 space-y-5`}>
      <div className="text-center">
        <span className="text-xs uppercase tracking-widest text-white/40">Your Match</span>
        <h2 className="text-2xl font-bold text-white mt-1">🎯 {partner.name}</h2>
      </div>

      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-white/40">Country</span>
          <span className="text-white">{country ? `${country.flag} ${country.name}` : partner.country_code}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-white/40">Description</span>
          <span className="text-white text-right max-w-[200px]">&ldquo;{partner.description}&rdquo;</span>
        </div>
      </div>

      <div className="bg-white/5 rounded-xl p-4 border border-white/10">
        <p className="text-xs uppercase tracking-widest text-white/40 mb-2">Your Challenge</p>
        <p className="text-white/90 text-sm italic">&ldquo;{challenge.text}&rdquo;</p>
      </div>

      <div className="text-center bg-white/5 rounded-xl p-4 border border-white/10">
        <p className="text-xs uppercase tracking-widest text-white/40 mb-1">Your Code</p>
        <p className="text-4xl font-mono font-bold tracking-[0.3em] text-white">{matchCode}</p>
        <p className="text-xs text-white/30 mt-2">Show this to your match when they find you</p>
      </div>
    </div>
  )
}
