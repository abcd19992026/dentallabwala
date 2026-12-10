import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'
import { AccessSuspended } from '@/components/AccessSuspended'
import { PaymentDueNotice } from '@/components/PaymentDueNotice'
import { PAYMENT_CONTROL_ENABLED, PAYMENT_DEADLINE, isPaymentLab, useNow } from '@/lib/paymentDue'

/**
 * AuthGuard — protects all /app/* routes.
 * If user is not authenticated, redirect to /login.
 * Shows a loading screen while the session is being initialized.
 */
export function AuthGuard() {
  const { user, isLoading, isInitialized, labId } = useAuthStore()
  const location = useLocation()
  const now = useNow()

  // While session is being resolved, show a loading screen
  if (isLoading || !isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    // Preserve the attempted location for redirect after login
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (PAYMENT_CONTROL_ENABLED && isPaymentLab(labId)) {
    // After the deadline: render only the block screen, so no app page (or its
    // data fetching) ever mounts. Nothing is deleted or modified.
    if (now >= PAYMENT_DEADLINE) {
      return <AccessSuspended />
    }
    // Before the deadline: warning notice on every login / refresh
    return (
      <>
        <PaymentDueNotice now={now} />
        <Outlet />
      </>
    )
  }

  return <Outlet />
}
