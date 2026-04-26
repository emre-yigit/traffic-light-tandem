'use client'

import { Color } from '@/types'

const colorConfig: { value: Color; label: string; emoji: string; bg: string; glow: string; border: string }[] = [
  { value: 'green', label: 'Single', emoji: '🟢', bg: 'bg-green-500/20', glow: 'shadow-[0_0_30px_rgba(34,197,94,0.5)]', border: 'border-green-500' },
  { value: 'yellow', label: "It's complicated", emoji: '🟡', bg: 'bg-yellow-500/20', glow: 'shadow-[0_0_30px_rgba(234,179,8,0.5)]', border: 'border-yellow-500' },
  { value: 'red', label: 'Taken', emoji: '🔴', bg: 'bg-red-500/20', glow: 'shadow-[0_0_30px_rgba(239,68,68,0.5)]', border: 'border-red-500' },
]

interface ColorPickerProps {
  selected: Color | null
  onChange: (color: Color) => void
}

export default function ColorPicker({ selected, onChange }: ColorPickerProps) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {colorConfig.map(c => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(c.value)}
          className={`
            flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all duration-200
            min-h-[100px] active:scale-95
            ${selected === c.value
              ? `${c.border} ${c.bg} ${c.glow}`
              : 'border-white/10 bg-white/5 hover:bg-white/10'
            }
          `}
        >
          <span className="text-3xl mb-2">{c.emoji}</span>
          <span className={`text-sm font-medium ${selected === c.value ? 'text-white' : 'text-white/60'}`}>
            {c.label}
          </span>
        </button>
      ))}
    </div>
  )
}
