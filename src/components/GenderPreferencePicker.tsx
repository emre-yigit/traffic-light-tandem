'use client'

import { GenderPreference } from '@/types'

interface GenderPreferencePickerProps {
  selected: GenderPreference[]
  onChange: (prefs: GenderPreference[]) => void
}

export default function GenderPreferencePicker({ selected, onChange }: GenderPreferencePickerProps) {
  const toggle = (pref: GenderPreference) => {
    if (selected.includes(pref)) {
      // Allow deselecting — validation happens at form level
      onChange(selected.filter(p => p !== pref))
    } else {
      onChange([...selected, pref])
    }
  }

  const options: { value: GenderPreference; emoji: string; label: string }[] = [
    { value: 'men', emoji: '👨', label: 'Men' },
    { value: 'women', emoji: '👩', label: 'Women' },
  ]

  return (
    <div className="flex gap-3">
      {options.map(opt => {
        const active = selected.includes(opt.value)
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => toggle(opt.value)}
            className={`flex-1 p-3 rounded-xl border-2 text-center transition-all ${
              active
                ? 'bg-green-500/15 border-green-500 text-white shadow-[0_0_12px_rgba(34,197,94,0.25)]'
                : 'bg-white/[0.03] border-white/10 text-white/25 hover:bg-white/[0.06] grayscale'
            }`}
          >
            <span className={`text-2xl ${active ? '' : 'opacity-40'}`}>{opt.emoji}</span>
            <p className={`text-xs mt-1 font-medium flex items-center justify-center gap-1 ${active ? 'text-green-400' : 'text-white/25'}`}>
              {active && <span>&#10003;</span>}
              {opt.label}
            </p>
          </button>
        )
      })}
    </div>
  )
}
