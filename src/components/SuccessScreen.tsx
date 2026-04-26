'use client'

import { useEffect } from 'react'
import confetti from 'canvas-confetti'

interface SuccessScreenProps {
  round: number
  onBackToLobby: () => void
}

export default function SuccessScreen({ round, onBackToLobby }: SuccessScreenProps) {
  useEffect(() => {
    const duration = 3000
    const end = Date.now() + duration

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#22c55e', '#eab308', '#ef4444'],
      })
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#22c55e', '#eab308', '#ef4444'],
      })

      if (Date.now() < end) {
        requestAnimationFrame(frame)
      }
    }
    frame()
  }, [])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <div className="text-7xl mb-5 animate-bounce">🏆</div>
      <h1 className="text-4xl font-bold text-white mb-3">You matched!</h1>
      <p className="text-white/60 text-base mb-6">
        Show this screen to the ESN team to claim your reward!
      </p>
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 mb-6">
        <p className="text-green-400 font-semibold text-lg">
          ✓ Round {round} complete
        </p>
      </div>
      <button
        onClick={onBackToLobby}
        className="px-8 py-3 min-h-[48px] rounded-xl bg-white/10 border border-white/10 text-white/70 hover:bg-white/20 hover:text-white transition-colors text-sm font-medium"
      >
        ← Back to Lobby
      </button>
    </div>
  )
}
