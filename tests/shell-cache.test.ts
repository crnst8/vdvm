import { expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

function worker(match: (...args: unknown[]) => Promise<Response | undefined>) {
  const listeners = new Map<string, (e: unknown) => void>()
  const fetch = vi.fn(async () => new Response('network'))
  const source = readFileSync('src/sw/sw-template.js', 'utf8').replace('__PRECACHE__', '[]')
  runInNewContext(source, {URL, Response, fetch, caches:{open:async()=>({match})}, self:{registration:{scope:'https://example.test/app/'},addEventListener:(name:string, fn:(e:unknown)=>void)=>listeners.set(name,fn)}})
  const request = async (mode: string, url: string) => {
    let response!: Promise<Response>
    listeners.get('fetch')!({request:{method:'GET',mode,url},respondWith:(p:Promise<Response>)=>{response=p}})
    return response
  }
  return {request,fetch}
}
it('serves the cached shell before requesting the network', async () => {
  const w = worker(async () => new Response('cached shell'))
  expect(await (await w.request('navigate','https://example.test/app/')).text()).toBe('cached shell')
  expect(w.fetch).not.toHaveBeenCalled()
})
it('serves immutable assets when preview responses vary on Origin', async () => {
  const match = vi.fn(async (_req:unknown, options:unknown) => (options as {ignoreVary?:boolean})?.ignoreVary ? new Response('cached asset') : undefined)
  const w = worker(match)
  expect(await (await w.request('cors','https://example.test/app/assets/hash.js')).text()).toBe('cached asset')
  expect(w.fetch).not.toHaveBeenCalled()
})
