// Library navigation: one sheet whose bottom page is always the library, with machine
// details pushed on top. Opening a machine from the panel or from search opens the sheet at
// library → machine, so Back always leads to the library, showing that machine's maker.

export interface NavState {
  open: boolean
  /** Machine IDs pushed above the library, bottom first. */
  stack: string[]
  /** Maker the machines tab should show; the counter changes on every request, even for the same maker. */
  reveal: { maker: string; n: number } | null
  /** Direction of the last step through library order (the page slides in from that side). */
  dir: 1 | -1
}

export type NavAction =
  | { type: 'library' }
  | { type: 'close' }
  | { type: 'push'; id: string }
  | { type: 'pop' }
  /** Replace the top page (previous/next machine), or push when only the library is shown. */
  | { type: 'step'; id: string; dir: 1 | -1 }
  /** Open at library → machine, with the library showing the machine's maker. */
  | { type: 'details'; id: string; maker: string }
  /** Back to the library, showing one maker. */
  | { type: 'reveal'; maker: string }

export const initialNav: NavState = { open: false, stack: [], reveal: null, dir: 1 }

const reveal = (s: NavState, maker: string) => ({ maker, n: (s.reveal?.n ?? 0) + 1 })

export function navReducer(s: NavState, a: NavAction): NavState {
  switch (a.type) {
    case 'library':
      return { ...s, open: true, stack: [] }
    case 'close':
      return s.open ? { ...s, open: false } : s
    case 'push':
      return s.stack[s.stack.length - 1] === a.id ? { ...s, open: true } : { ...s, open: true, stack: [...s.stack, a.id] }
    case 'pop':
      return { ...s, stack: s.stack.slice(0, -1) }
    case 'step':
      return { ...s, open: true, stack: [...s.stack.slice(0, -1), a.id], dir: a.dir }
    case 'details':
      return { ...s, open: true, stack: [a.id], reveal: reveal(s, a.maker) }
    case 'reveal':
      return { ...s, open: true, stack: [], reveal: reveal(s, a.maker) }
  }
}

export type NavMotion = 'push' | 'pop' | 'step' | 'none'

/** How the shown page changed between two stacks. */
export function navMotion(prev: string[], next: string[]): NavMotion {
  if (next.length > prev.length) return 'push'
  if (next.length < prev.length) return 'pop'
  if (next.length && next[next.length - 1] !== prev[prev.length - 1]) return 'step'
  return 'none'
}
