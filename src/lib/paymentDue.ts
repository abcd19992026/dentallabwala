import { useEffect, useState } from 'react'

/**
 * Pending-payment control for lab users (/app/*).
 *
 * UI only: no data is read, changed or deleted. Everything stays safe in the
 * database; only the screen shown to the lab user changes.
 *
 * - Before PAYMENT_DEADLINE: warning notice on every login/refresh (closable).
 * - From PAYMENT_DEADLINE:   lab is blocked until payment (not closable).
 * To restore normal access, set PAYMENT_CONTROL_ENABLED = false.
 */
export const PAYMENT_CONTROL_ENABLED = false
/** Only this lab (R-DENTAL LABORATORY, Ramesh Kumar) is affected. Other labs are untouched. */
export const PAYMENT_LAB_IDS = ['48e9b9f8-2362-4fcc-ab42-ff03327bab45']
export const PAYMENT_OWNER_NAME = 'Ramesh Kumar'
export const PAYMENT_AMOUNT = 4000
/** 11 December 2026, 12:00 noon IST */
export const PAYMENT_DEADLINE = new Date('2026-12-11T12:00:00+05:30').getTime()
export const PAYMENT_DEADLINE_LABEL = '11 December 2026, 12:00 PM (noon)'

export function isPaymentLab(labId: string | null): boolean {
  return !!labId && PAYMENT_LAB_IDS.includes(labId)
}

/** Offset between the server clock and this device's clock (ms). */
let serverOffset: number | null = null
async function loadServerOffset(): Promise<number> {
  if (serverOffset !== null) return serverOffset
  try {
    const res = await fetch(`${window.location.origin}/?t=${Date.now()}`, {
      method: 'HEAD',
      cache: 'no-store',
    })
    const header = res.headers.get('date')
    const serverTime = header ? new Date(header).getTime() : NaN
    serverOffset = Number.isFinite(serverTime) ? serverTime - Date.now() : 0
  } catch {
    serverOffset = 0
  }
  return serverOffset
}

/**
 * Current time, ticking every second. Uses the server's clock when available
 * so changing the device date/time does not bypass the deadline.
 */
export function useNow(): number {
  const [offset, setOffset] = useState(serverOffset ?? 0)
  const [now, setNow] = useState(() => Date.now() + (serverOffset ?? 0))

  useEffect(() => {
    let alive = true
    loadServerOffset().then((o) => alive && setOffset(o))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    const tick = () => setNow(Date.now() + offset)
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [offset])

  return now
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}
