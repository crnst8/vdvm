import { flushDraft } from '../data/draftFlush'
// Registers the shell service worker in production builds. Updates activate
// only while the transport is stopped; the new shell is used on next load.
import { transport } from '../audio/instance'

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  let controlled = !!navigator.serviceWorker.controller
  let shellStale = false
  const reloadWhenSafe = () => {
    if (!shellStale || transport.getSnapshot().playing || document.querySelector('dialog[open]')) return
    flushDraft()
    location.reload()
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!controlled) { controlled = true; return }
    shellStale = true
    if (document.visibilityState === 'hidden') reloadWhenSafe()
  })
  const url = `${import.meta.env.BASE_URL}sw.js`
  navigator.serviceWorker.register(url, { scope: import.meta.env.BASE_URL }).then((reg) => {
    const activateWhenStopped = () => {
      const waiting = reg.waiting
      if (!waiting) return
      if (!transport.getSnapshot().playing) waiting.postMessage({ type: 'SKIP_WAITING' })
    }
    let lastUpdate = 0
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastUpdate >= 30 * 60 * 1000) { lastUpdate = Date.now(); void reg.update().catch(() => {}) }
      reloadWhenSafe()
    })
    activateWhenStopped()
    reg.addEventListener('updatefound', () => {
      reg.installing?.addEventListener('statechange', activateWhenStopped)
    })
    transport.subscribe(activateWhenStopped)
  }, () => {
    /* No service worker: the app still works online; media cache still works. */
  })
}
