// Machine details, a page of the library sheet: kits, history, then ways to move to other
// machines (same maker, neighbours in library order, surprise me).
import type { CatalogIndex, Machine } from '../contract/types'
import { kitChoices, kitsOf, sortMachines, type MachineSort } from '../data/catalog'
import { Art } from './Art'
import { KitKeys } from './KitSheet'
import { useArtwork } from './useArtwork'
import { ShuffleIcon, StarIcon, TriangleIcon } from './icons'

const STATUS_TEXT: Record<string, string> = {
  provisional: 'Provisional: name taken from the sample collection; not yet verified against original documentation.',
  verified: 'Verified against original documentation.',
  unresolved: 'Unresolved: the exact model is still being researched.',
}

export interface MachinePageProps {
  machine: Machine
  index: CatalogIndex
  /** Library order; previous/next follow it. */
  sort: MachineSort
  resolve: (rel: string) => string
  activeKitId: string | null
  loadingKitId: string | null
  progress: { done: number; total: number }
  favourites: Set<string>
  onToggleFavourite: (machineId: string) => void
  onSelectKit: (kitId: string) => void
  /** Open another machine on top of this one (Back returns here). */
  onOpen: (machineId: string) => void
  /** Show a neighbouring machine in place of this one; dir is the direction in library order. */
  onStep: (machineId: string, dir: 1 | -1) => void
  /** Back to the library, showing every machine of one maker. */
  onRevealMaker: (maker: string) => void
}

export function MachinePage(props: MachinePageProps) {
  const m = props.machine
  const index = props.index
  const logoUrl = useArtwork(m.logo && !m.photo ? props.resolve(m.logo.url) : null, m.logo?.sha256 ?? null)

  const ordered = sortMachines(index.machines, props.sort)
  const at = ordered.findIndex((x) => x.id === m.id)
  const prev = ordered.length > 1 ? ordered[(at - 1 + ordered.length) % ordered.length] : null
  const next = ordered.length > 1 ? ordered[(at + 1) % ordered.length] : null
  // The 12 same-maker machines nearest to this one in library order (models sort within a maker).
  const allSameMaker = ordered.filter((x) => x.manufacturer === m.manufacturer && x.id !== m.id)
  const sameMaker = [...allSameMaker]
    .sort((a, b) => Math.abs(ordered.indexOf(a) - at) - Math.abs(ordered.indexOf(b) - at))
    .slice(0, 12)
    .sort((a, b) => ordered.indexOf(a) - ordered.indexOf(b))
  const fav = props.favourites.has(m.id)
  const others = ordered.filter((x) => x.id !== m.id)
  const surprise = () => {
    if (others.length) props.onStep(others[Math.floor(Math.random() * others.length)].id, 1)
  }

  return (
    // With an image: image beside (wide) or above (narrow) the details. Without one: no
    // placeholder, the maker's plate sits in the title row.
    <div className={`machine${m.photo ? ' machine--photo' : ''}`}>
      {m.photo && <Art photo={m.photo} logo={null} label={m.displayName} resolve={props.resolve} eager className="machine__hero" />}
      <div className="machine__info">
        <div className="machine__title">
          {!m.photo && m.logo && logoUrl && <img className="machine__plate" src={logoUrl} alt="" width={m.logo.width} height={m.logo.height} />}
          <div className="machine__names">
            <p className="machine__name">{m.model}</p>
            <p className="muted machine__maker">{m.year ? `${m.manufacturer} · ${m.year}` : m.manufacturer}</p>
          </div>
          <button
            type="button"
            className={`iconbtn iconbtn--big${fav ? ' iconbtn--fav' : ''}`}
            aria-pressed={fav}
            aria-label={fav ? 'Remove from favourites' : 'Add to favourites'}
            onClick={() => props.onToggleFavourite(m.id)}
          >
            <StarIcon filled={fav} />
          </button>
        </div>
        <KitKeys label={`${m.displayName} kits`} kits={kitChoices(m, kitsOf(index, m.id))} activeKitId={props.activeKitId}
          loadingKitId={props.loadingKitId} progress={props.progress} onSelectKit={props.onSelectKit} />
        {m.history && <p className="machine__history">{m.history.text}</p>}
      </div>

      <nav className="explore" aria-label="Explore machines">
        <h3>{m.manufacturer}</h3>
        {sameMaker.length > 0 && (
          <ul className="explore__row">
            {sameMaker.map((x) => (
              <li key={x.id}>
                <button type="button" className="mini" onClick={() => props.onOpen(x.id)}>
                  {/* Same maker: the logo would repeat on every tile, so a tile has the machine's image or only its name. */}
                  {x.photo && <Art photo={x.photo} logo={null} label={x.model} resolve={props.resolve} className="mini__art" />}
                  <span className="mini__name">{x.model}</span>
                  {props.favourites.has(x.id) && <StarIcon filled className="mini__star" aria-label="Favourite" />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="textbtn explore__all" onClick={() => props.onRevealMaker(m.manufacturer)}>
          {allSameMaker.length ? `All ${allSameMaker.length + 1} ${m.manufacturer} machines` : `${m.manufacturer} in the library`}
        </button>
        <h3>Browse</h3>
        <div className="explore__step">
          <button type="button" className="keybtn keybtn--quiet explore__nav" disabled={!prev} onClick={() => prev && props.onStep(prev.id, -1)}>
            <TriangleIcon dir="left" />
            <span>{prev?.displayName ?? '—'}</span>
          </button>
          <button type="button" className="keybtn keybtn--quiet explore__nav explore__nav--next" disabled={!next} onClick={() => next && props.onStep(next.id, 1)}>
            <span>{next?.displayName ?? '—'}</span>
            <TriangleIcon dir="right" />
          </button>
        </div>
        <button type="button" className="keybtn keybtn--quiet explore__surprise" disabled={!others.length} onClick={surprise}>
          <ShuffleIcon /> Surprise me
        </button>
      </nav>

      <details className="machine__details">
        <summary>About this entry</summary>
        <dl className="machine__facts">
          <dt>Identity</dt>
          <dd>{STATUS_TEXT[m.identityStatus] ?? m.identityStatus}</dd>
          {m.aliases.length > 0 && (
            <>
              <dt>Also listed as</dt>
              <dd>{m.aliases.join(', ')}</dd>
            </>
          )}
          <dt>Samples</dt>
          <dd>Attribution is provisional until the library curation confirms the recordings.</dd>
        </dl>
        {!m.photo && <p className="muted">No verified photo of this model yet.</p>}
      </details>
    </div>
  )
}
