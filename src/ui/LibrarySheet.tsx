// Library: one sheet holding a stack of pages. The bottom page is always the library (tabs
// for Machines, Patterns, Sounds, then Offline in the browser or Sources in the plugin; the
// last tab used is remembered). Machine details are pushed on top of it, so Back always
// leads to the library. Pages below the top stay mounted, so the library keeps its scroll
// position, tab and expanded cards while a machine is shown.
//
// Motion: a pushed page slides in from the right over the library, which moves a little to
// the left (the iOS navigation pattern); Back reverses it. Stepping to the previous or next
// machine replaces the page with a short sideways fade. On touch, a drag from the left edge
// of a pushed page follows the finger and goes back when released past a third of the width
// or flicked.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Machine } from '../contract/types'
import type { LibraryTab } from '../data/prefs'
import { navMotion, type NavMotion } from '../state/nav'
import { Sheet } from './Sheet'
import { MachinesTab, type MachinesTabProps } from './library/MachinesTab'
import { PatternsTab, type PatternsTabProps } from './library/PatternsTab'
import { SoundsTab, type SoundsTabProps } from './library/SoundsTab'
import { OfflineTab, type OfflineTabProps } from './library/OfflineTab'

const ALL_TABS: { id: LibraryTab; label: string }[] = [
  { id: 'machines', label: 'Machines' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'offline', label: 'Offline' },
  { id: 'sources', label: 'Sources' },
]

/** Edge swipe: where it may start (px from the page's left edge), how far or how fast it must go to pop. */
const EDGE_PX = 32
const POP_FRACTION = 1 / 3
const FLICK_PX_PER_MS = 0.5
/** How far the page below sits to the left while covered (matches .navpage--under in app.css). */
const UNDER_SHIFT = -0.28
const SETTLE_MS = 280
const EASE_DRAWER = 'cubic-bezier(0.32, 0.72, 0, 1)'

const pageKey = (stack: string[], i: number) => `${i}:${stack[i]}`

export function LibrarySheet(p: {
  open: boolean
  onClose: () => void
  tab: LibraryTab
  onTab: (t: LibraryTab) => void
  /** Machine IDs pushed above the library, bottom first. */
  stack: string[]
  /** Direction of the last previous/next step (the new page slides in from that side). */
  dir: 1 | -1
  onBack: () => void
  /** Panel control that opened the sheet, focused again on close. */
  returnFocusId: string
  machine: (id: string) => Machine | null
  renderMachine: (m: Machine) => ReactNode
  machines: MachinesTabProps | null
  patterns: PatternsTabProps
  sounds: SoundsTabProps | null
  /** Browser offline kits; null hides the tab. */
  offline: OfflineTabProps | null
  /** Plugin libraries and imports; null hides the tab. */
  sources?: ReactNode | null
}) {
  const TABS = ALL_TABS.filter((t) => (t.id !== 'offline' || p.offline) && (t.id !== 'sources' || p.sources))
  const tab = TABS.some((t) => t.id === p.tab) ? p.tab : TABS[0].id

  // Compare with the stack last shown to pick the motion. Changes while the sheet is closed, or
  // in the same update that opens it, show the new page without motion.
  const [shown, setShown] = useState({ stack: p.stack, open: p.open })
  const [motion, setMotion] = useState<{ kind: NavMotion; n: number }>({ kind: 'none', n: 0 })
  const [leaving, setLeaving] = useState<{ id: string; key: string } | null>(null)
  /** The control that pushed each page, for focus on Back. */
  const openers = useRef<(HTMLElement | null)[]>([])
  /** Set when an edge swipe already moved the page off; Back then needs no exit animation. */
  const swiped = useRef(false)
  if (shown.stack !== p.stack || shown.open !== p.open) {
    let kind = p.open && shown.open ? navMotion(shown.stack, p.stack) : 'none'
    if (swiped.current) {
      kind = 'none'
      swiped.current = false
    }
    if (kind === 'push') openers.current[p.stack.length] = document.activeElement as HTMLElement | null
    const top = shown.stack.length - 1
    setLeaving(kind === 'pop' && top >= 0 ? { id: shown.stack[top], key: pageKey(shown.stack, top) } : null)
    setMotion({ kind, n: motion.n + 1 })
    setShown({ stack: p.stack, open: p.open })
  }

  const depth = p.stack.length
  const stackRef = useRef<HTMLDivElement>(null)
  // Focus follows the page: the new page on push or step, the control that opened a page on Back.
  useLayoutEffect(() => {
    const root = stackRef.current
    if (!root || motion.kind === 'none') return
    if (motion.kind === 'pop') {
      const opener = openers.current[depth + 1]
      if (opener?.isConnected) opener.focus({ preventScroll: true })
      else root.querySelector<HTMLElement>('.navpage--top')?.focus({ preventScroll: true })
    } else {
      openers.current.length = depth + 1
      root.querySelector<HTMLElement>('.navpage--top')?.focus({ preventScroll: true })
    }
  }, [motion.n])
  // The leaving page is removed on its animationend; this covers a missed event.
  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => setLeaving(null), 600)
    return () => window.clearTimeout(t)
  }, [leaving])

  const edge = useEdgeSwipe(stackRef, depth > 0, () => {
    swiped.current = true
    p.onBack()
  })

  const tabs = (
    <div className="tabs" role="tablist" aria-label="Library sections">
      {TABS.map((t) => (
        <button
          key={t.id}
          id={`libtab-${t.id}`}
          type="button"
          role="tab"
          className="tab"
          aria-selected={tab === t.id}
          aria-controls="libpanel"
          tabIndex={tab === t.id ? 0 : -1}
          onClick={() => p.onTab(t.id)}
          onKeyDown={(e) => {
            const i = TABS.findIndex((x) => x.id === tab)
            const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null
            if (next === null) return
            e.preventDefault()
            const t2 = TABS[(next + TABS.length) % TABS.length]
            p.onTab(t2.id)
            document.getElementById(`libtab-${t2.id}`)?.focus()
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )

  const top = depth ? p.machine(p.stack[depth - 1]) : null
  const below = depth > 1 ? p.machine(p.stack[depth - 2]) : null
  const machinePage = (id: string, key: string, className: string, extra?: { onAnimationEnd?: () => void; inert?: boolean }) => {
    const m = p.machine(id)
    return (
      <section key={key} className={`navpage navpage--machine ${className}`} aria-label={m?.displayName} tabIndex={-1}
        inert={extra?.inert} onAnimationEnd={(e) => e.target === e.currentTarget && extra?.onAnimationEnd?.()}
        {...(className.includes('navpage--top') ? edge : {})}>
        {m && p.renderMachine(m)}
      </section>
    )
  }

  return (
    <Sheet
      open={p.open}
      onClose={p.onClose}
      title={top?.displayName ?? 'Library'}
      returnFocusId={p.returnFocusId}
      className="sheet--library"
      onBack={depth ? p.onBack : undefined}
      backLabel={depth ? (below?.model ?? 'Library') : undefined}
    >
      <div
        ref={stackRef}
        className={`navstack navstack--${motion.kind}`}
        style={{ '--dir': p.dir } as CSSProperties}
        onKeyDown={(e) => {
          // Alt+Left goes back, as in a browser.
          if (e.altKey && e.key === 'ArrowLeft' && depth) {
            e.preventDefault()
            p.onBack()
          }
        }}
      >
        <div className={`navpage navpage--library${depth ? ' navpage--under' : ' navpage--top'}`} inert={depth > 0} tabIndex={-1}>
          <div className="sheet__sub">{tabs}</div>
          <div key={tab} id="libpanel" role="tabpanel" aria-labelledby={`libtab-${tab}`} className="libpanel">
            {tab === 'machines' && (p.machines ? <MachinesTab {...p.machines} /> : <p className="empty">Loading catalog…</p>)}
            {tab === 'patterns' && <PatternsTab {...p.patterns} />}
            {tab === 'sounds' && (p.sounds ? <SoundsTab {...p.sounds} /> : <p className="empty">No kit loaded yet.</p>)}
            {tab === 'offline' && p.offline && <OfflineTab {...p.offline} />}
            {tab === 'sources' && p.sources}
          </div>
        </div>
        {p.stack.map((id, i) => {
          const isTop = i === depth - 1
          const enter = isTop && (motion.kind === 'push' || motion.kind === 'step') ? ` navpage--in-${motion.kind}` : ''
          return machinePage(id, pageKey(p.stack, i), isTop ? `navpage--top${enter}` : 'navpage--under', { inert: !isTop })
        })}
        {leaving && machinePage(leaving.id, `leaving:${leaving.key}`, 'navpage--out', { inert: true, onAnimationEnd: () => setLeaving(null) })}
      </div>
    </Sheet>
  )
}

/** Touch drag from the left edge of the top page back to the page below. Styles are written
 *  directly during the drag (no React state), then the release settles with the Web Animations API. */
function useEdgeSwipe(stackRef: React.RefObject<HTMLDivElement | null>, enabled: boolean, onPop: () => void) {
  const g = useRef<{ id: number; x0: number; y0: number; t0: number; dx: number; active: boolean; page: HTMLElement; under: HTMLElement | null } | null>(null)
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const clear = (el: HTMLElement | null) => el && Object.assign(el.style, { transform: '', transition: '', visibility: '', opacity: '' })
  const place = (page: HTMLElement, under: HTMLElement | null, dx: number) => {
    const w = page.offsetWidth || 1
    const f = Math.min(1, Math.max(0, dx / w))
    Object.assign(page.style, { transition: 'none', transform: `translateX(${dx}px)` })
    if (under) Object.assign(under.style, { transition: 'none', visibility: 'visible', opacity: String(0.5 + 0.5 * f), transform: `translateX(${UNDER_SHIFT * (1 - f) * 100}%)` })
  }
  if (!enabled) return {}
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType !== 'touch' || g.current || reduce()) return
      const page = e.currentTarget
      const x = e.clientX - page.getBoundingClientRect().left
      if (x > EDGE_PX) return
      const pages = [...(stackRef.current?.children ?? [])] as HTMLElement[]
      const under = pages[pages.indexOf(page) - 1] ?? null
      g.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, dx: 0, active: false, page, under }
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = g.current
      if (!s || s.id !== e.pointerId) return
      const dx = e.clientX - s.x0
      const dy = e.clientY - s.y0
      if (!s.active) {
        // Decide once the finger has moved: mostly sideways and to the right starts the swipe.
        if (Math.hypot(dx, dy) < 8) return
        if (dx <= 0 || Math.abs(dy) > dx) {
          g.current = null
          return
        }
        s.active = true
        s.page.setPointerCapture(e.pointerId)
      }
      s.dx = Math.max(0, dx)
      place(s.page, s.under, s.dx)
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const s = g.current
      if (!s || s.id !== e.pointerId) return
      g.current = null
      if (!s.active) return
      const w = s.page.offsetWidth || 1
      const speed = s.dx / Math.max(1, e.timeStamp - s.t0)
      const pop = s.dx > w * POP_FRACTION || (speed > FLICK_PX_PER_MS && s.dx > 24)
      const left = 1 - s.dx / w
      const duration = Math.max(120, SETTLE_MS * (pop ? left : 1 - left))
      const opts = { duration, easing: EASE_DRAWER, fill: 'forwards' as const }
      const a = s.page.animate([{ transform: `translateX(${s.dx}px)` }, { transform: pop ? 'translateX(100%)' : 'translateX(0)' }], opts)
      s.under?.animate([{ transform: s.under.style.transform, opacity: s.under.style.opacity }, { transform: pop ? 'translateX(0)' : `translateX(${UNDER_SHIFT * 100}%)`, opacity: pop ? '1' : '0.5' }], opts)
      void a.finished.then(() => {
        if (pop) onPop()
        // After React has re-rendered the stack, drop the drag styles and the held animation frames.
        requestAnimationFrame(() => {
          for (const el of [s.page, s.under]) {
            clear(el)
            el?.getAnimations().forEach((x) => x instanceof CSSAnimation || x instanceof CSSTransition ? null : x.cancel())
          }
        })
      })
    },
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => {
      const s = g.current
      if (!s || s.id !== e.pointerId) return
      g.current = null
      clear(s.page)
      clear(s.under)
    },
  }
}
