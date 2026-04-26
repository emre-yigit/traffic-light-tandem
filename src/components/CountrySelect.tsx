'use client'

import { useState, useRef, useEffect } from 'react'
import { countries } from '@/lib/countries'

interface CountrySelectProps {
  selected: string | null
  onChange: (code: string) => void
}

export default function CountrySelect({ selected, onChange }: CountrySelectProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)

  const selectedCountry = countries.find(c => c.code === selected)
  const filtered = countries.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full p-3 rounded-xl bg-white/5 border border-white/10 text-left flex items-center justify-between hover:bg-white/10 transition-colors"
      >
        {selectedCountry ? (
          <span className="text-white">
            {selectedCountry.flag} {selectedCountry.name}
          </span>
        ) : (
          <span className="text-white/40">Select your country...</span>
        )}
        <span className="text-white/40">▾</span>
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2">
            <input
              type="text"
              placeholder="Search country..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full p-2 rounded-lg bg-white/5 border border-white/10 text-white placeholder-white/30 text-sm outline-none focus:border-white/30"
              autoFocus
            />
          </div>
          <div className="max-h-[200px] overflow-y-auto">
            {filtered.map(c => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  onChange(c.code)
                  setOpen(false)
                  setSearch('')
                }}
                className={`w-full p-2 px-3 text-left text-sm hover:bg-white/10 transition-colors flex items-center gap-2
                  ${selected === c.code ? 'bg-white/10 text-white' : 'text-white/70'}`}
              >
                <span>{c.flag}</span>
                <span>{c.name}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="p-3 text-center text-white/30 text-sm">No countries found</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
