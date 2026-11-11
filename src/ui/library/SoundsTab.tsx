import { useState } from 'react'
import type { KitManifest, Sample } from '../../contract/types'
import { iconFor } from '../../data/catalog'
import { formatDb } from '../VolumeSheet'
import { TriangleIcon, ChevronIcon, INSTRUMENT_ICONS } from '../icons'

export interface SoundsTabProps {
  kit: KitManifest
  tracks: Record<string, { sampleId: string; gainDb: number } | undefined>
  selectedSlotId: string | null
  pending: {slotId: string; sampleId: string} | null
  onSelectSlot: (slotId: string) => void
  onChooseSample: (slotId: string, s: Sample, dir?: -1 | 1) => void
  onVolume: (slotId: string) => void
  onPitch: (slotId: string) => void
}

export function SoundsTab(p: SoundsTabProps) {
  const [open, setOpen] = useState<string | null>(p.selectedSlotId)
  const [filter, setFilter] = useState('')
  return (
    <div className="stab">
      <ul className="slist">
        {p.kit.slots.map((slot) => {
          const Icon = INSTRUMENT_ICONS[iconFor(slot.icon)]
          const t = p.tracks[slot.id]
          const sampleId = t?.sampleId ?? slot.defaultSampleId
          const sample = p.kit.samples.find((s) => s.id === sampleId)
          const missing = !slot.sampleIds.includes(sampleId)
          const expanded = open === slot.id
          const sounds = slot.sampleIds.map(id => p.kit.samples.find(s => s.id === id)!).filter(Boolean).filter(s => (s.label ?? s.id).toLowerCase().includes(filter.toLowerCase()))
          const at = sounds.findIndex(s => s.id === (p.pending?.slotId === slot.id ? p.pending.sampleId : sampleId))
          const step = (dir: -1 | 1) => { const s = sounds[(at + dir + sounds.length) % sounds.length]; if (s) p.onChooseSample(slot.id, s, dir) }
          return (
            <li key={slot.id} className={`srow${slot.id === p.selectedSlotId ? ' srow--selected' : ''}`}>
              <div className="srow__line">
                <button type="button" className="srow__main" onClick={() => p.onSelectSlot(slot.id)} aria-pressed={slot.id === p.selectedSlotId}>
                  <Icon className="srow__icon" />
                  <span className="srow__text">
                    <span className="srow__name">{slot.label}</span>
                    <span className={`srow__meta${missing ? ' lib__error' : ''}`}>
                      {missing ? 'Sound missing' : (sample?.label ?? 'Default')}
                      {t && t.gainDb !== 0 ? ` · ${formatDb(t.gainDb)}` : ''}
                    </span>
                  </span>
                </button>
                <button type="button" className="textbtn" onClick={() => p.onVolume(slot.id)}>
                  Volume
                </button>
                <button type="button" className="textbtn" onClick={() => p.onPitch(slot.id)}>
                  Pitch
                </button>
                {slot.sampleIds.length > 1 ? (
                  <button
                    type="button"
                    className="iconbtn"
                    aria-expanded={expanded}
                    aria-label={`${slot.sampleIds.length} sounds for ${slot.label}`}
                    onClick={() => { setFilter(''); setOpen(expanded ? null : slot.id) }}
                  >
                    <span className="sound-count">{slot.sampleIds.length}</span><ChevronIcon open={expanded} />
                  </button>
                ) : (
                  <span className="srow__spacer" aria-hidden="true" />
                )}
              </div>
              {expanded && <div className="sound-tools">
                <div className="sound-stepper">
                  <button type="button" aria-label="Previous sound" disabled={!sounds.length} onClick={() => step(-1)}><TriangleIcon dir="left" /></button>
                  <output><span>{sounds[at]?.label ?? sample?.label}</span><b>{Math.max(0, at + 1)}/{sounds.length}</b></output>
                  <button type="button" aria-label="Next sound" disabled={!sounds.length} onClick={() => step(1)}><TriangleIcon dir="right" /></button>
                </div>
                {slot.sampleIds.length > 12 && <input type="search" aria-label="Filter sounds" placeholder="Filter" value={filter} onChange={e => setFilter(e.target.value)} />}
                {!sounds.length && <span>No sounds</span>}
              </div>}
              {expanded && (
                <ul className="variants" role="radiogroup" aria-label={`Sound for ${slot.label}`}>
                  {sounds.map((s) => {
                    const id = s.id
                    return (
                      <li key={id}>
                        <button type="button" role="radio" aria-checked={id === sampleId} aria-busy={p.pending?.slotId === slot.id && p.pending.sampleId === id}
                          ref={el => { if (el && id === sampleId) requestAnimationFrame(() => el.scrollIntoView({block:'nearest'})) }}
                          onKeyDown={e => {
                            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
                            e.preventDefault()
                            const rows = [...e.currentTarget.closest('ul')!.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
                            rows[(rows.indexOf(e.currentTarget) + (e.key === 'ArrowUp' ? -1 : 1) + rows.length) % rows.length]?.focus()
                          }}
                          className={`variant${p.pending?.slotId === slot.id && p.pending.sampleId === id ? ' variant--loading' : ''}`} onClick={() => p.onChooseSample(slot.id, s)}>
                          <span className="variant__dot" aria-hidden="true" />
                          <span>{s.label ?? id}</span>
                          <span className="muted variant__meta">
                            {s.durationSec.toFixed(2)} s{id === slot.defaultSampleId ? ' · default' : ''}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
