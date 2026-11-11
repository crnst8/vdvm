// Flush the current draft before a service-worker shell reload.
let flush: (() => void) | null = null
export function setDraftFlush(fn: (() => void) | null) { flush = fn }
export function flushDraft() { flush?.() }
