/**
 * true = block lab users after login; false = normal access (CURRENT).
 * To suspend again (e.g. non-payment), just set this to true. Board is kept for reuse.
 * Only blocks the UI for lab users (/app/*). No data is read, changed or
 * deleted — everything stays safe in the database.
 */
export const ACCESS_SUSPENDED = false

/** Full-screen, non-dismissable block shown after login while access is suspended. */
export function AccessSuspended() {
  return (
    <div
      role="alert"
      className="min-h-screen bg-slate-950 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-red-600 bg-slate-900 p-6 md:p-8 text-center shadow-2xl shadow-red-900/40">
        <div className="text-5xl mb-3">⚠️</div>
        <h1 className="text-xl md:text-2xl font-extrabold text-red-500">
          Server has stopped working
        </h1>
        <p className="mt-3 text-slate-300 text-sm md:text-base">
          Please contact the Authority / Admin to restore access.
        </p>
      </div>
    </div>
  )
}
