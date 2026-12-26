import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '@/lib/supabase/client'

type Status = 'checking' | 'locked' | 'open' | 'error'

/**
 * Asks for the 4-digit PIN each time Expenses is opened, for labs that have one.
 * The expense page is not mounted (and loads no data) until the PIN is accepted.
 */
export function ExpensePinGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(isSupabaseConfigured ? 'checking' : 'open')
  const [pin, setPin] = useState('')
  const [message, setMessage] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)

  const check = useCallback(async () => {
    setStatus('checking')
    const { data, error } = await supabase.rpc('expense_pin_required')
    // Stay closed if the answer is unknown
    setStatus(error ? 'error' : data ? 'locked' : 'open')
  }, [])

  useEffect(() => {
    if (isSupabaseConfigured) check()
  }, [check])

  const verify = async (value: string) => {
    setIsVerifying(true)
    const { data, error } = await supabase.rpc('verify_expense_pin', { p_pin: value })
    setIsVerifying(false)
    if (data === true) {
      setStatus('open')
      return
    }
    setPin('')
    setMessage(error ? 'Could not check the PIN. Check your internet and try again.' : 'Wrong PIN.')
  }

  const handleChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4)
    setPin(digits)
    setMessage('')
    if (digits.length === 4) verify(digits)
  }

  if (status === 'open') return <>{children}</>

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-4">
      <div className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
        {status === 'checking' ? (
          <Loader2 className="w-6 h-6 mx-auto animate-spin text-slate-400" />
        ) : status === 'error' ? (
          <>
            <p className="text-sm text-slate-300">Could not open Expenses. Check your internet.</p>
            <button type="button" onClick={check} className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold">
              Try again
            </button>
          </>
        ) : (
          <>
            <Lock className="w-7 h-7 mx-auto text-blue-400" />
            <label htmlFor="expense-pin" className="block text-sm font-semibold text-white">
              Enter 4-digit PIN
            </label>
            <input
              id="expense-pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={pin}
              disabled={isVerifying}
              onChange={(e) => handleChange(e.target.value)}
              className="w-full text-center text-2xl tracking-[0.6em] px-3 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <p role="alert" className="text-xs text-red-400 min-h-4">{message}</p>
          </>
        )}
      </div>
    </div>
  )
}
