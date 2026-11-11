import { useEffect, useState } from 'react'
import type { KitChoice } from '../data/catalog'
import { ChevronIcon } from './icons'
// Kit picker for machines with several kits. Picking loads the kit and keeps the
// sheet open, so kits can be compared while a pattern plays.
import { Sheet } from './Sheet'

/** Kit keys: the playing kit is latched with a lit LED; a loading kit fills with its progress. */
export function KitKeys(props: {
  label: string
  kits: KitChoice[]
  activeKitId: string | null
  loadingKitId: string | null
  progress: { done: number; total: number }
  onSelectKit: (kitId: string) => void
  autofocus?: boolean
}) {
  const main = props.kits.filter(k => k.group !== 'unsorted')
  const unsorted = props.kits.filter(k => k.group === 'unsorted')
  const activeUnsorted = unsorted.some(k => k.id === props.activeKitId || k.id === props.loadingKitId)
  const [expanded, setExpanded] = useState(activeUnsorted)
  useEffect(() => { if (activeUnsorted) setExpanded(true) }, [activeUnsorted, props.activeKitId, props.loadingKitId])
  const showUnsorted = expanded || !main.length
  const grid = (kits: KitChoice[]) => (
    <div className="kitgrid" role="radiogroup" aria-label={props.label}>
      {kits.map((k) => {
        const active = k.id === props.activeKitId
        const loading = k.id === props.loadingKitId
        return (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={k.full + (k.meta ? `, ${k.meta}` : '')}
            title={k.full + (k.meta ? `, ${k.meta}` : '')}
            data-autofocus={props.autofocus && active ? '' : undefined}
            className={`tkey kitkey kitkey--grid${active ? ' tkey--latched kitkey--active' : ''}${loading ? ' kitkey--loading' : ''}`}
            onKeyDown={e => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
              e.preventDefault()
              const keys = [...e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
              keys[(keys.indexOf(e.currentTarget) + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1) + keys.length) % keys.length]?.focus()
            }}
            onClick={() => !active && props.onSelectKit(k.id)}
          >
            <span className="kitkey__led" aria-hidden="true" />
            <span className="kitkey__label">{k.label}</span>
            {loading && props.progress.total > 0 && (
              <span className="kitkey__progress" style={{ width: `${(props.progress.done / props.progress.total) * 100}%` }} aria-hidden="true" />
            )}
          </button>
        )
      })}
    </div>
  )
  return <>{grid(main)}{unsorted.length > 0 && <>
    {main.length > 0 && <button type="button" className="kitgroup" aria-expanded={showUnsorted} onClick={() => setExpanded(!showUnsorted)}>Unsorted <span>{unsorted.length}</span><ChevronIcon open={showUnsorted} /></button>}
    {showUnsorted && grid(unsorted)}
  </>}</>
}

export function KitSheet(props: {
  open: boolean
  onClose: () => void
  title: string
  kits: KitChoice[]
  activeKitId: string | null
  loadingKitId: string | null
  progress: { done: number; total: number }
  onSelectKit: (kitId: string) => void
}) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title={props.title} className="sheet--kits" returnFocusId="kits-button">
      <KitKeys label={props.title} kits={props.kits} activeKitId={props.activeKitId} loadingKitId={props.loadingKitId}
        progress={props.progress} onSelectKit={props.onSelectKit} autofocus />
    </Sheet>
  )
}
