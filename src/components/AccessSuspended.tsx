import { PAYMENT_AMOUNT } from '@/lib/paymentDue'

/**
 * Full-screen, non-dismissable block shown after the payment deadline.
 * UI only: no data is read, changed or deleted.
 */
export function AccessSuspended() {
  return (
    <div
      role="alert"
      className="min-h-screen bg-slate-950 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-red-600 bg-slate-900 p-6 md:p-8 text-center shadow-2xl shadow-red-900/40">
        <div className="text-5xl mb-3">🔒</div>
        <h1 className="text-xl md:text-2xl font-extrabold text-red-500">
          FINAL NOTICE: LAB PERMANENTLY CLOSED
        </h1>
        <p className="mt-3 text-slate-300 text-sm md:text-base">
          Dear Ramesh Kumar, due to non-payment of dues despite repeated reminders, your lab has been{' '}
          <b className="text-white">permanently closed</b>.
        </p>
        <p className="mt-4 rounded-lg border border-amber-500 bg-amber-500/10 px-3 py-2 font-bold text-amber-300">
          To activate, you have to pay ₹{PAYMENT_AMOUNT.toLocaleString('en-IN')}
        </p>
        <p className="mt-4 text-slate-400 text-xs md:text-sm">
          If you have already paid, please share the payment proof with the Authority / Admin.
        </p>
      </div>
    </div>
  )
}
