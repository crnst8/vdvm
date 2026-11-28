import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CatalogIndex, Machine } from '../../contract/types'
import { kitChoices, kitsOf, machineGroup, preferredKit, sortMachines, type MachineSort } from '../../data/catalog'
import type { ArrowScope } from '../../data/prefs'
import { MachineCard } from './MachineCard'
import { ChevronIcon } from '../icons'
import { useArtwork } from '../useArtwork'

/** The maker's logo, once per group; loads when the header is rendered. */
function GroupLogo({ machines, resolve }: { machines: Machine[]; resolve: (rel: string) => string }) {
  const logo = machines.find((m) => m.logo)?.logo ?? null
  const url = useArtwork(logo ? resolve(logo.url) : null, logo?.sha256 ?? null)
  if (!logo || !url) return null
  return <img className="mgroup__logo" src={url} alt="" width={logo.width} height={logo.height} />
}

type Filter = 'all' | 'favourites' | 'recent'
const view = { query: '', filter: 'all' as Filter, openMakers: null as Set<string> | null, chosenMaker: null as string | null, expandedMachineId: undefined as string | null | undefined, scrollTop: 0, revealed: 0 }
const idleProgress = { done: 0, total: 0 }
function useViewState<K extends keyof typeof view>(key: K, fallback: (typeof view)[K]) {
  const [value, update] = useState<(typeof view)[K]>(view[key] ?? fallback)
  const set = (next: (typeof view)[K] | ((cur: (typeof view)[K]) => (typeof view)[K])) => update(cur => {
    const value = typeof next === 'function' ? next(cur) : next
    view[key] = value
    return value
  })
  return [value, set] as const
}

/** Scroll the nearest scrolling ancestor so `el` sits at its top ('start') or just inside it
 *  ('nearest'). Unlike scrollIntoView this also works while the library page is covered by a
 *  machine page (hidden), and it never scrolls the sheet's clipped wrappers. */
function scrollWithin(el: Element | null | undefined, block: 'start' | 'nearest') {
  const box = el?.parentElement?.closest('.mmakers, #libpanel')
  if (!el || !box) return
  const r = el.getBoundingClientRect()
  const b = box.getBoundingClientRect()
  if (block === 'start') box.scrollTop += r.top - b.top
  else if (r.top < b.top) box.scrollTop += r.top - b.top
  else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom
}

/** Width (px) from which browsing by manufacturer shows makers and machines side by side. */
const SPLIT_MIN = 760

/** True while the element is at least `min` px wide. */
function useWiderThan(min: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setWide(el.getBoundingClientRect().width >= min)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [min])
  return [ref, wide] as const
}

export interface MachinesTabProps {
  index: CatalogIndex
  resolve: (rel: string) => string
  activeKitId: string | null
  loadingKitId: string | null
  progress: { done: number; total: number }
  favourites: Set<string>
  recents: string[]
  savedKitIds: Set<string>
  arrowScope: ArrowScope
  onArrowScope: (s: ArrowScope) => void
  /** Library order: grouped by manufacturer, or by decade in release-year order. */
  sort: MachineSort
  onSort: (s: MachineSort) => void
  onSelectKit: (kitId: string) => void
  onToggleFavourite: (machineId: string) => void
  onDetails: (machineId: string) => void
  /** Show one maker (from machine details or the panel); the counter repeats a request for the same maker. */
  reveal?: { maker: string; n: number } | null
}

const matches = (m: Machine, q: string) =>
  !q || [m.displayName, m.manufacturer, m.model, ...m.aliases, ...(m.year ? [String(m.year), machineGroup(m, 'year')] : [])].some((s) => s.toLowerCase().includes(q))

export function MachinesTab(p: MachinesTabProps) {
  const [query, setQuery] = useViewState('query', '')
  const [filter, setFilter] = useViewState('filter', 'all')
  const q = query.trim().toLowerCase()
  const activeMachineId = p.index.kits.find((k) => k.id === p.activeKitId)?.machineId ?? null
  const activeMachine = p.index.machines.find((m) => m.id === activeMachineId) ?? null
  // The group (manufacturer, or decade when sorted by year) of the playing machine.
  const activeMaker = activeMachine ? machineGroup(activeMachine, p.sort) : null
  // Browsing all machines shows groups as bundles; the playing machine's group starts open.
  const bundled = filter === 'all' && !q
  const [openMakers, setOpenMakers] = useViewState('openMakers', new Set(activeMaker ? [activeMaker] : []))
  const [root, wide] = useWiderThan(SPLIT_MIN)
  const split = wide && bundled
  const [chosenMaker, setChosenMaker] = useViewState('chosenMaker', activeMaker)
  // Switching order opens and chooses the playing machine's group in the new grouping.
  const chooseSort = (sort: MachineSort) => {
    if (sort === p.sort) return
    const group = activeMachine ? machineGroup(activeMachine, sort) : null
    if (group) {
      setChosenMaker(group)
      setOpenMakers((cur) => new Set([...(cur ?? []), group]))
    }
    p.onSort(sort)
  }
  // A reveal request clears the search and filter and shows the maker: chosen in the split view,
  // opened and scrolled to in the bundled list.
  useLayoutEffect(() => {
    const r = p.reveal
    if (!r || r.n === view.revealed) return
    view.revealed = r.n
    setQuery('')
    setFilter('all')
    p.onSort('maker')
    setChosenMaker(r.maker)
    setOpenMakers((cur) => new Set([...(cur ?? []), r.maker]))
    // Two frames: after the bundle has opened and after the saved scroll position is restored on mount.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scrollWithin(root.current?.querySelector(`[data-maker="${CSS.escape(r.maker)}"]`), 'start')
      const box = root.current?.closest('#libpanel')
      if (box) view.scrollTop = box.scrollTop
    }))
  }, [p.reveal?.n])
  // Keep the chosen maker in view in its column (on open, and when it changes).
  useLayoutEffect(() => {
    if (split) scrollWithin(root.current?.querySelector('.mmaker[aria-current]'), 'nearest')
  }, [split, chosenMaker, root])
  const toggleMaker = (maker: string, el: HTMLElement | null) => {
    setOpenMakers((cur) => {
      const next = new Set(cur ?? [])
      if (next.has(maker)) next.delete(maker)
      else {
        next.add(maker)
        requestAnimationFrame(() => el?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
      }
      return next
    })
  }

  const recentMachines = useMemo(() => {
    const ids: string[] = []
    for (const kitId of p.recents) {
      const mid = p.index.kits.find((k) => k.id === kitId)?.machineId
      if (mid && !ids.includes(mid)) ids.push(mid)
    }
    return ids.map((id) => p.index.machines.find((m) => m.id === id)).filter((m): m is Machine => !!m)
  }, [p.index, p.recents])

  const shown = useMemo(() => {
    if (filter === 'recent') return recentMachines.filter((m) => matches(m, q))
    const all = sortMachines(p.index.machines, p.sort).filter((m) => matches(m, q))
    return filter === 'favourites' ? all.filter((m) => p.favourites.has(m.id)) : all
  }, [filter, q, p.index, p.favourites, p.sort, recentMachines])

  // Group by manufacturer or decade, keeping display order (recent view stays ungrouped: order is the point).
  const byYear = p.sort === 'year' && filter !== 'recent'
  const groups = useMemo(() => {
    if (filter === 'recent') return [{ maker: '', machines: shown }]
    const byGroup = new Map<string, Machine[]>()
    for (const m of shown) {
      const g = machineGroup(m, p.sort)
      byGroup.set(g, [...(byGroup.get(g) ?? []), m])
    }
    return [...byGroup].map(([maker, machines]) => ({ maker, machines }))
  }, [shown, filter, p.sort])

  const [expandedMachineId, setExpandedMachineId] = useViewState('expandedMachineId', activeMachineId && kitsOf(p.index, activeMachineId).length > 1 ? activeMachineId : null)
  const toggleKits = useCallback((id: string) => setExpandedMachineId(cur => cur === id ? null : id), [])
  const choices = useMemo(() => new Map(p.index.machines.map(m => [m.id, kitChoices(m, kitsOf(p.index, m.id))])), [p.index])
  const preferred = useMemo(() => new Map(p.index.machines.map(m => [m.id, preferredKit(p.index, m.id, p.recents)?.id ?? null])), [p.index, p.recents])
  useLayoutEffect(() => {
    const el = root.current
    const scrollers = () => [el?.querySelector('.mmachines'), el?.closest('.libpanel'), el?.closest('dialog')].filter((x): x is Element => !!x)
    const restore = requestAnimationFrame(() => { for (const x of scrollers()) if (x.scrollHeight > x.clientHeight) { x.scrollTop = view.scrollTop; break } })
    const save = (e: Event) => { const target = e.target as Element; if (scrollers().includes(target)) view.scrollTop = target.scrollTop }
    document.addEventListener('scroll', save, true)
    return () => { cancelAnimationFrame(restore); document.removeEventListener('scroll', save, true) }
  }, [root, split])
  const card = (m: Machine) => (
    <MachineCard
      key={m.id}
      machine={m}
      kits={kitsOf(p.index, m.id)}
      kitChoices={choices.get(m.id)}
      expanded={expandedMachineId === m.id}
      onToggleKits={toggleKits}
      activeKitId={p.activeKitId}
      loadingKitId={p.loadingKitId}
      progress={kitsOf(p.index, m.id).some(k => k.id === p.loadingKitId) ? p.progress : idleProgress}
      favourite={p.favourites.has(m.id)}
      savedOffline={p.index.kits.some((k) => k.machineId === m.id && p.savedKitIds.has(k.id))}
      showLogo={filter === 'recent' || byYear}
      preferredKitId={preferred.get(m.id) ?? null}
      resolve={p.resolve}
      onSelectKit={p.onSelectKit}
      onToggleFavourite={p.onToggleFavourite}
      onDetails={p.onDetails}
    />
  )


  // Wide: makers on the left, the chosen maker's machines on the right; arrows move between makers.
  const splitView = () => {
    const current = groups.find((g) => g.maker === chosenMaker) ?? groups.find((g) => g.maker === activeMaker) ?? groups[0]
    const choose = (i: number) => {
      const g = groups[(i + groups.length) % groups.length]
      setChosenMaker(g.maker)
      requestAnimationFrame(() => document.getElementById(`mmaker-${i}`)?.focus())
    }
    return (
      <div className="mtab__split">
        <nav className="mmakers" aria-label={byYear ? 'Decades' : 'Manufacturers'}>
          {groups.map((g, i) => (
            <button
              key={g.maker}
              id={`mmaker-${i}`}
              type="button"
              className="mmaker"
              aria-current={g === current ? 'true' : undefined}
              onClick={() => setChosenMaker(g.maker)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
                e.preventDefault()
                choose(i + (e.key === 'ArrowDown' ? 1 : -1))
              }}
            >
              {byYear ? <span className="mmaker__era">{g.maker}</span> : <>
                <GroupLogo machines={g.machines} resolve={p.resolve} />
                <span className="mmaker__name">{g.maker}</span>
              </>}
              {g.maker === activeMaker && <span className="led led--on" aria-label="Playing" />}
              {g.machines.some((m) => p.favourites.has(m.id)) && <span className="mbundle__star" aria-label="Has favourites">★</span>}
              <span className="mbundle__count">{g.machines.length}</span>
            </button>
          ))}
        </nav>
        <section className="mmachines" aria-label={current?.maker}>
          <ul className="mlist" key={current?.maker}>{current?.machines.map(card)}</ul>
        </section>
      </div>
    )
  }

  return (
    <div ref={root} className={`mtab${split ? ' mtab--split' : ''}`}>
      <div className="mtab__tools">
        <div className="mtab__find">
          <input
            className="lib__search"
            type="search"
            name="machine-search"
            placeholder={`Search ${p.index.machines.length} machines`}
            aria-label="Search machines"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="chips mtab__sort" role="group" aria-label="Order">
            {(['maker', 'year'] as const).map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={p.sort === s} disabled={filter === 'recent'} onClick={() => chooseSort(s)}>
                {s === 'maker' ? 'Maker' : 'Year'}
              </button>
            ))}
          </div>
        </div>
        <div className="chips" role="group" aria-label="Show">
          {(['all', 'favourites', 'recent'] as const).map((f) => (
            <button key={f} type="button" className="chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'favourites' ? `★ Favourites${p.favourites.size ? ` ${p.favourites.size}` : ''}` : 'Recent'}
            </button>
          ))}
        </div>
        {filter === 'favourites' && (
          <div className="mtab__scope" role="group" aria-label="Kit arrows beside the logo step through">
            <span>Logo arrows step through</span>
            <span className="chips">
              <button type="button" className="chip" aria-pressed={p.arrowScope === 'all'} onClick={() => p.onArrowScope('all')}>
                All
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={p.arrowScope === 'favourites'}
                disabled={p.favourites.size === 0}
                onClick={() => p.onArrowScope('favourites')}
              >
                Favourites
              </button>
            </span>
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="empty">
          {q ? 'No machines' : filter === 'favourites' ? 'No favourites' : 'No recent machines'}
        </p>
      ) : split ? splitView() : (
        groups.map((g) =>
          bundled ? (
            <section key={g.maker} data-maker={g.maker} className={`mbundle${openMakers?.has(g.maker) ? ' mbundle--open' : ''}`}>
              <button
                type="button"
                className="mbundle__head"
                aria-expanded={openMakers?.has(g.maker)}
                onClick={(e) => toggleMaker(g.maker, e.currentTarget.parentElement)}
              >
                {!byYear && <GroupLogo machines={g.machines} resolve={p.resolve} />}
                <span className="mbundle__name">{g.maker}</span>
                <span className="mbundle__meta">
                  {g.maker === activeMaker && <span className="led led--on" aria-label="Playing" />}
                  {g.machines.some((m) => p.favourites.has(m.id)) && <span className="mbundle__star" aria-label="Has favourites">★</span>}
                  <span className="mbundle__count">{g.machines.length}</span>
                  <ChevronIcon open={!!openMakers?.has(g.maker)} />
                </span>
              </button>
              {openMakers?.has(g.maker) && <ul className="mlist mbundle__list">{g.machines.map(card)}</ul>}
            </section>
          ) : (
            <section key={g.maker || 'recent'} className="mgroup" aria-label={g.maker || 'Recent'}>
              {g.maker && (
                <h4 className="mgroup__head">
                  {!byYear && <GroupLogo machines={g.machines} resolve={p.resolve} />}
                  <span className="mgroup__maker">{g.maker}</span> <span className="mgroup__count">{g.machines.length}</span>
                </h4>
              )}
              <ul className="mlist">{g.machines.map(card)}</ul>
            </section>
          ),
        )
      )}
    </div>
  )
}
