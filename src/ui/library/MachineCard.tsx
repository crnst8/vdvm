import { memo } from 'react'
import { KitKeys } from '../KitSheet'
import type { KitChoice } from '../../data/catalog'
import type { KitEntry, Machine } from '../../contract/types'
import { Art } from '../Art'
import { ChevronIcon, InfoIcon, StarIcon } from '../icons'

export interface MachineCardProps {
  machine: Machine
  kits: KitEntry[]
  kitChoices?: KitChoice[]
  expanded?: boolean
  onToggleKits?: (id: string) => void
  activeKitId: string | null
  loadingKitId: string | null
  progress: { done: number; total: number }
  favourite: boolean
  savedOffline: boolean
  /** Kit a tap loads (the machine's most recently used kit, else its first). */
  preferredKitId: string | null
  /** False inside a manufacturer group, whose header already shows the logo. */
  showLogo: boolean
  resolve: (rel: string) => string
  onSelectKit: (kitId: string) => void
  onToggleFavourite: (id: string) => void
  onDetails: (id: string) => void
}

/** Short first sentence of the history for a one-line preview. */
export const firstSentence = (text: string) => {
  const m = text.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : text).trim()
}

export const MachineCard = memo(function MachineCard(p: MachineCardProps) {
  const m = p.machine
  const active = p.kits.some((k) => k.id === p.activeKitId)
  const loading = p.kits.find((k) => k.id === p.loadingKitId)
  const primary = p.kits.find((k) => k.id === p.activeKitId) ?? p.kits.find((k) => k.id === p.preferredKitId) ?? p.kits[0]
  const pct = loading && p.progress.total ? Math.round((p.progress.done / p.progress.total) * 100) : 0
  return (
    <li className={`mcard${active ? ' mcard--active' : ''}${loading ? ' mcard--loading' : ''}`}>
      <button
        type="button"
        className="mcard__main"
        aria-current={active ? 'true' : undefined}
        aria-label={`${m.displayName}${active ? ', playing' : loading ? ', loading' : ''}. Load`}
        disabled={!primary}
        onClick={() => primary && p.onSelectKit(primary.id)}
      >
        <Art photo={m.photo} logo={p.showLogo ? m.logo : null} label={m.model} resolve={p.resolve} className="mcard__art" />
        <span className="mcard__text">
          <span className="mcard__name">{m.model}</span>
          <span className="mcard__maker">
            {m.manufacturer}
            {m.year ? ` · ${m.year}` : ''}
            {p.savedOffline ? ' · offline' : ''}
          </span>
          {m.history && <span className="mcard__blurb">{firstSentence(m.history.text)}</span>}
        </span>
        <span className="mcard__state" aria-hidden="true">
          {active ? <span className="led led--on" /> : loading ? `${pct}%` : null}
        </span>
        {loading && <span className="mcard__progress" style={{ width: `${pct}%` }} aria-hidden="true" />}
      </button>
      <div className="mcard__side">
        {p.kits.length > 1 && <button type="button" className="iconbtn" aria-label={`${p.kits.length} kits of ${m.displayName}`} aria-expanded={p.expanded ?? false} onClick={e => {
          p.onToggleKits?.(m.id)
          const card = e.currentTarget.closest('li')
          requestAnimationFrame(() => card?.scrollIntoView({ block: 'nearest' }))
        }}>{p.kits.length}<ChevronIcon open={!!p.expanded} /></button>}
        <button
          type="button"
          className={`iconbtn${p.favourite ? ' iconbtn--fav' : ''}`}
          aria-pressed={p.favourite}
          aria-label={`${p.favourite ? 'Remove' : 'Add'} ${m.displayName} ${p.favourite ? 'from' : 'to'} favourites`}
          onClick={() => p.onToggleFavourite(m.id)}
        >
          <StarIcon filled={p.favourite} />
        </button>
        <button type="button" className="iconbtn" aria-label={`About ${m.displayName}`} onClick={() => p.onDetails(m.id)}>
          <InfoIcon />
        </button>
      </div>
      {p.expanded && p.kitChoices && <div className="mcard__kits"><KitKeys label={`${m.displayName} kits`} kits={p.kitChoices} activeKitId={p.activeKitId} loadingKitId={p.loadingKitId} progress={p.progress} onSelectKit={p.onSelectKit} /></div>}
    </li>
  )
})
