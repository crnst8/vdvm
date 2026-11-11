import { afterEach, expect, it, vi } from 'vitest'
import { fetchCatalogJson } from '../src/data/cache'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })
it('returns the cached index after two seconds and updates it when the network finishes', async () => {
  vi.useFakeTimers()
  let finish!: (r: Response) => void
  const put = vi.fn(async () => {})
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(resolve => { finish = resolve })))
  vi.stubGlobal('caches', {open: async () => ({match: async () => new Response('old'), put})})
  const result = fetchCatalogJson('https://example.test/catalog/index.json', {revalidate:true})
  await vi.advanceTimersByTimeAsync(2001)
  expect(await (await result).text()).toBe('old')
  finish(new Response('new'))
  await vi.advanceTimersByTimeAsync(0)
  expect(put).toHaveBeenCalledOnce()
})
it('waits for the network when no cached index exists', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('new')))
  vi.stubGlobal('caches', {open: async () => ({match: async () => undefined})})
  expect(await (await fetchCatalogJson('https://example.test/catalog/index.json', {revalidate:true})).text()).toBe('new')
})
