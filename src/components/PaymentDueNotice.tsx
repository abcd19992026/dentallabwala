import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

const LOCK_SECONDS = 5 * 60

/**
 * Full-screen payment overdue notice.
 * Mounted by AuthGuard, so it appears only after login: once per session and
 * again after a refresh. Can be closed only after the countdown ends.
 * UI only — it does not read or change any data.
 */
export function PaymentDueNotice() {
  const [closed, setClosed] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(LOCK_SECONDS)

  useEffect(() => {
    if (closed) return
    // Clock-based, so the countdown stays correct if the tab is in the background
    const endsAt = Date.now() + LOCK_SECONDS * 1000
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)))
    tick()
    const timer = window.setInterval(tick, 500)

    // Block mouse, touch and keyboard access to the app behind the notice
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')

    return () => {
      window.clearInterval(timer)
      root?.removeAttribute('inert')
    }
  }, [closed])

  if (closed) return null

  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const seconds = String(secondsLeft % 60).padStart(2, '0')

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-notice-title"
      className="fixed inset-0 z-[2147483647] overflow-y-auto bg-black/95"
    >
      <div className="min-h-full flex items-center justify-center p-2 md:p-4">
        <div className="relative w-full max-w-lg md:max-w-5xl rounded-2xl border-2 border-red-600 bg-slate-950 text-slate-200 shadow-2xl shadow-red-900/50 overflow-hidden">
          <div className="bg-red-600 px-12 py-2 md:py-3 text-center text-white">
            <h2 id="payment-notice-title" className="text-base md:text-xl font-extrabold tracking-wide">
              ⚠️ URGENT: PAYMENT OVERDUE
            </h2>
            <p className="text-xs md:text-sm font-semibold">Final Notice: Immediate Action Required</p>
            {secondsLeft === 0 && (
              <button
                type="button"
                onClick={() => setClosed(true)}
                aria-label="Close notice"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white text-red-700 font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="p-3 md:p-5 space-y-2 md:space-y-0 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-3 text-[length:clamp(11px,1.7dvh,14px)] leading-snug md:text-sm md:leading-relaxed">
            <div className="space-y-2 md:space-y-3">
            <p>Dear Ramesh Ji,</p>
            <p>
              Your software payment of <b className="text-white">₹5,500</b> is still pending,
              despite earlier reminders.
            </p>

            <p className="rounded-lg border border-amber-500 bg-amber-500/10 px-3 py-1.5 md:py-2 text-center font-bold text-amber-300">
              Last date to pay: 30 November 2026, 11:59 PM
            </p>

            <p>
              If the payment is not received by this date, then{' '}
              <b className="text-white">from 1 December 2026</b>:
            </p>
            <ol className="list-decimal pl-5 space-y-0.5 md:space-y-1">
              <li>
                <b className="text-red-400">
                  Your software access will be suspended. You will not be able to use the software.
                </b>
              </li>
              <li>
                An <b className="text-white">extra ₹2,000</b> Server Reactivation &amp; Late Payment
                Charge will apply.
              </li>
              <li>
                You will have to pay <b className="text-white">₹7,500</b> (₹5,500 + ₹2,000) to
                restore access.
              </li>
            </ol>
            </div>

            <div className="space-y-2 md:space-y-3">
            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 md:py-2">
              <p className="font-bold text-white">Why the extra ₹2,000?</p>
              <p>
                This is the <b className="text-white">Server Reactivation Charge</b> along with the
                late payment charge. It covers the long payment delay, repeated follow-ups, and the
                technical work needed to reactivate your server and software service after
                suspension.
              </p>
            </div>

            <p className="font-bold text-white">
              Pay ₹5,500 on or before 30 November 2026 to avoid the extra charge and service
              interruption.
            </p>
            <p className="text-slate-400">
              If you have already paid, please share the payment proof with our agent.
            </p>
            </div>

            <div className="md:col-span-2 border-t border-slate-800 pt-2 text-center">
              {secondsLeft > 0 ? (
                <>
                  <p className="text-slate-400">You can close this notice in</p>
                  <p className="font-mono text-2xl md:text-3xl font-bold text-red-500 tabular-nums">
                    {minutes}:{seconds}
                  </p>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setClosed(true)}
                  className="w-full rounded-lg bg-red-600 py-2 md:py-2.5 font-bold text-white hover:bg-red-500"
                >
                  Close Notice
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
