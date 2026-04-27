'use client'

import { useEffect, useState } from 'react'

interface CountdownTimerProps {
  roundStartedAt: string
  roundDurationSeconds: number
  onExpired?: () => void
}

export default function CountdownTimer({
  roundStartedAt,
  roundDurationSeconds,
  onExpired,
}: CountdownTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const elapsed = (Date.now() - new Date(roundStartedAt).getTime()) / 1000
    return Math.max(0, Math.ceil(roundDurationSeconds - elapsed))
  })

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = (Date.now() - new Date(roundStartedAt).getTime()) / 1000
      const remaining = Math.max(0, Math.ceil(roundDurationSeconds - elapsed))
      setSecondsLeft(remaining)

      if (remaining <= 0) {
        clearInterval(interval)
        onExpired?.()
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [roundStartedAt, roundDurationSeconds, onExpired])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60

  const isUrgent = secondsLeft <= 60
  const isWarning = secondsLeft <= 180 && !isUrgent

  return (
    <div className={`text-center font-mono text-sm px-3 py-1.5 rounded-lg border ${
      isUrgent
        ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse'
        : isWarning
        ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'
        : 'bg-white/5 border-white/10 text-white/60'
    }`}>
      {secondsLeft <= 0 ? (
        <span>Time&apos;s up!</span>
      ) : (
        <span>{minutes}:{seconds.toString().padStart(2, '0')}</span>
      )}
    </div>
  )
}
