'use client'

import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

interface QRCodeModalProps {
  roomCode: string
  onClose: () => void
}

export default function QRCodeModal({ roomCode, onClose }: QRCodeModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!canvasRef.current) return

    const joinUrl = `${window.location.origin}/join/${roomCode}`

    QRCode.toCanvas(canvasRef.current, joinUrl, {
      width: 280,
      margin: 2,
      color: {
        dark: '#ffffff',
        light: '#00000000',
      },
    }).catch(() => setError(true))
  }, [roomCode])

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6"
      onClick={onClose}
    >
      <div
        className="bg-[#1a1a2e] border border-white/10 rounded-2xl p-8 max-w-sm w-full text-center"
        onClick={e => e.stopPropagation()}
      >
        <h2 className="text-xl font-bold text-white mb-2">Join Room</h2>
        <p className="text-white/40 text-sm mb-6 font-mono">/{roomCode}</p>

        <div className="flex justify-center mb-6">
          {error ? (
            <p className="text-red-400 text-sm">Failed to generate QR code</p>
          ) : (
            <canvas ref={canvasRef} />
          )}
        </div>

        <p className="text-white/30 text-xs mb-6">
          Scan this QR code to join the room
        </p>

        <button
          onClick={onClose}
          className="px-6 py-3 rounded-xl bg-white/10 border border-white/10 text-white/70 hover:bg-white/20 transition-colors text-sm font-medium"
        >
          Close
        </button>
      </div>
    </div>
  )
}
