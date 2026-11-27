import { describe, expect, it } from 'vitest'
import { initialNav, navMotion, navReducer, type NavAction, type NavState } from '../src/state/nav'

const run = (...actions: NavAction[]) => actions.reduce<NavState>(navReducer, initialNav)

describe('library navigation', () => {
  it('opens at the library with nothing pushed', () => {
    expect(run({ type: 'library' })).toMatchObject({ open: true, stack: [] })
  })

  it('opens details from the panel above the library, revealing the maker', () => {
    const s = run({ type: 'details', id: 'linn-linndrum', maker: 'Linn' })
    expect(s).toMatchObject({ open: true, stack: ['linn-linndrum'], reveal: { maker: 'Linn', n: 1 } })
    // Back always leads to the library.
    expect(navReducer(s, { type: 'pop' }).stack).toEqual([])
  })

  it('pushes machines on top and pops one at a time', () => {
    const s = run({ type: 'library' }, { type: 'push', id: 'a' }, { type: 'push', id: 'b' })
    expect(s.stack).toEqual(['a', 'b'])
    expect(navReducer(s, { type: 'pop' }).stack).toEqual(['a'])
  })

  it('does not push the page already on top twice', () => {
    expect(run({ type: 'push', id: 'a' }, { type: 'push', id: 'a' }).stack).toEqual(['a'])
  })

  it('steps replace the top page and record the direction', () => {
    const s = run({ type: 'push', id: 'a' }, { type: 'push', id: 'b' }, { type: 'step', id: 'c', dir: -1 })
    expect(s.stack).toEqual(['a', 'c'])
    expect(s.dir).toBe(-1)
  })

  it('reveal returns to the library and counts repeated requests for one maker', () => {
    const s = run({ type: 'details', id: 'a', maker: 'Roland' }, { type: 'reveal', maker: 'Roland' })
    expect(s).toMatchObject({ open: true, stack: [], reveal: { maker: 'Roland', n: 2 } })
  })

  it('close keeps the stack for the motion check and reopening at the library clears it', () => {
    const closed = run({ type: 'details', id: 'a', maker: 'Roland' }, { type: 'close' })
    expect(closed).toMatchObject({ open: false, stack: ['a'] })
    expect(navReducer(closed, { type: 'library' }).stack).toEqual([])
    expect(navReducer(closed, { type: 'close' })).toBe(closed)
  })

  it('names the motion between two stacks', () => {
    expect(navMotion([], ['a'])).toBe('push')
    expect(navMotion(['a', 'b'], ['a'])).toBe('pop')
    expect(navMotion(['a'], ['b'])).toBe('step')
    expect(navMotion(['a'], ['a'])).toBe('none')
    expect(navMotion([], [])).toBe('none')
  })
})
