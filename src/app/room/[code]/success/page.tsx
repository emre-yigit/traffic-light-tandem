'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import SuccessScreen from '@/components/SuccessScreen'

export default function SuccessPage({ params }: { params: { code: string } }) {
  const router = useRouter()
  const [round, setRound] = useState(1)

  useEffect(() => {
    const storedRound = localStorage.getItem('completedRound')
    if (storedRound) {
      setRound(parseInt(storedRound, 10))
    }
  }, [])

  return (
    <SuccessScreen
      round={round}
      onBackToLobby={() => router.push(`/room/${params.code}/lobby`)}
    />
  )
}
