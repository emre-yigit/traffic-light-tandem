'use client'

import { useState } from 'react'

interface DurationSelectorProps {
  value: number | null
  onChange: (seconds: number | null) => void
}

const presets = [
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '20 min', seconds: 1200 },
]

export default function DurationSelector({ value, onChange }: DurationSelectorProps) {
  const [customMinutes, setCustomMinutes] = useState('')
  const [showCustom, setShowCustom] = useState(false)

  return (
    <div className="space-y-2">
      <div className="flex gap-2 flex-wrap">
        {presets.map(preset => (
          <button
            key={preset.seconds}
            type="button"
            onClick={() => {
              setShowCustom(false)
              onChange(preset.seconds)
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              value === preset.seconds && !showCustom
                ? 'bg-white/15 border border-white/30 text-white'
                : 'bg-white/5 border border-white/10 text-white/40 hover:bg-white/10'
            }`}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setShowCustom(true)
            onChange(null)
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            showCustom
              ? 'bg-white/15 border border-white/30 text-white'
              : 'bg-white/5 border border-white/10 text-white/40 hover:bg-white/10'
          }`}
        >
          Custom
        </button>
        <button
          type="button"
          onClick={() => {
            setShowCustom(false)
            onChange(null)
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
            value === null && !showCustom
              ? 'bg-white/15 border border-white/30 text-white'
              : 'bg-white/5 border border-white/10 text-white/40 hover:bg-white/10'
          }`}
        >
          No limit
        </button>
      </div>
      {showCustom && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={120}
            value={customMinutes}
            onChange={e => {
              setCustomMinutes(e.target.value)
              const mins = parseInt(e.target.value, 10)
              if (mins > 0 && mins <= 120) {
                onChange(mins * 60)
              }
            }}
            placeholder="Minutes"
            className="w-24 p-2 rounded-lg bg-white/5 border border-white/10 text-white text-sm outline-none focus:border-white/30"
          />
          <span className="text-white/30 text-xs">minutes</span>
        </div>
      )}
    </div>
  )
}
