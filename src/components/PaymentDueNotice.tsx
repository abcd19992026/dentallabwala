import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  PAYMENT_AMOUNT,
  PAYMENT_DEADLINE,
  PAYMENT_DEADLINE_LABEL,
  formatCountdown,
} from '@/lib/paymentDue'

/**
 * Full-screen payment warning shown on every login / refresh before the
 * deadline. Can be closed immediately with the ✕ button.
 * UI only — it does not read or change any data.
 */
export function PaymentDueNotice({ now }: { now: number }) {
  const [closed, setClosed] = useState(false)

  useEffect(() => {
    if (closed) return
    // Block mouse, touch and keyboard access to the app behind the notice
    const root = document.getElementById('root')
    root?.setAttribute('inert', '')
    return () => root?.removeAttribute('inert')
  }, [closed])

  if (closed) return null

  const amount = PAYMENT_AMOUNT.toLocaleString('en-IN')

  return createPortal(
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-notice-title"
      className="fixed inset-0 z-[2147483647] overflow-y-auto bg-black/95"
    >
      <div className="min-h-full flex items-center justify-center p-2 md:p-4">
        <div className="relative w-full max-w-lg md:max-w-2xl rounded-2xl border-2 border-red-600 bg-slate-950 text-slate-200 shadow-2xl shadow-red-900/50 overflow-hidden">
          <div className="bg-red-600 px-12 py-2 md:py-3 text-center text-white">
            <h2 id="payment-notice-title" className="text-base md:text-xl font-extrabold tracking-wide">
              ⚠️ FINAL WARNING: LAB WILL BE CLOSED
            </h2>
            <p className="text-xs md:text-sm font-semibold">Payment overdue — immediate action required</p>
            <button
              type="button"
              onClick={() => setClosed(true)}
              aria-label="Close notice"
              className="absolute top-2 right-3 w-8 h-8 rounded-full bg-white text-red-700 font-bold"
            >
              ✕
            </button>
          </div>

          <div className="p-3 md:p-6 space-y-2 md:space-y-3 text-sm leading-snug">
            <p>Dear Ramesh Ji,</p>
            <p>
              Despite many reminders, your pending payment of{' '}
              <b className="text-white">₹{amount}</b> has still not been received.
            </p>

            <p className="rounded-lg border border-red-500 bg-red-500/10 px-3 py-2 text-center font-bold text-red-300">
              Your lab will be <span className="text-white">permanently closed</span> on
              <br />
              {PAYMENT_DEADLINE_LABEL}
            </p>

            <p>
              After that time you will not be able to use the software. To activate it again you
              will have to pay <b className="text-white">₹{amount}</b>.
            </p>

            <div className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-center">
              <p className="text-slate-400 text-xs">Time left before lab is closed</p>
              <p className="font-mono text-2xl md:text-3xl font-bold text-red-500 tabular-nums">
                {formatCountdown(PAYMENT_DEADLINE - now)}
              </p>
            </div>

            <p className="font-bold text-white text-center">
              Pay ₹{amount} before {PAYMENT_DEADLINE_LABEL} to keep your lab running.
            </p>
            <p className="text-slate-400 text-xs text-center">
              If you have already paid, please share the payment proof with our agent.
            </p>

            <button
              type="button"
              onClick={() => setClosed(true)}
              className="w-full rounded-lg bg-slate-800 py-2 font-semibold text-slate-200 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
