import type { ReactNode } from 'react'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/features/auth/hooks/useAuth'

/** Layout of the standalone Dentivo Expenses app: a title bar and the page */
export function ExpensesShell({ children }: { children: ReactNode }) {
  const { logout } = useAuth()

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-950">
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <span className="font-bold text-white">Dentivo Expenses</span>
        <button type="button" onClick={logout} className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white">
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </header>
      <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
    </div>
  )
}
