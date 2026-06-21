import { useAuth } from '../context/AuthContext';

export default function PendingApprovalPage() {
  const { access, profile, signOut } = useAuth();

  const title =
    access.reason === 'cancelled'
      ? 'Account cancelled'
      : access.reason === 'pending_approval'
        ? 'Awaiting approval'
        : 'Access restricted';

  const message =
    access.reason === 'cancelled'
      ? 'Your account has been cancelled. Contact your administrator for assistance.'
      : access.reason === 'pending_approval' && profile?.role === 'admin'
        ? 'Your institution registration is pending. A Super Admin must set your status to Active before you can access the dashboard.'
        : access.reason === 'pending_approval' && profile?.role === 'employee'
          ? 'Your employee account is not yet active. Contact your institution admin.'
          : 'You do not have access to this application at this time.';

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ backgroundColor: '#F5F0E6' }}
    >
      <div className="max-w-md bg-white rounded-2xl p-8 shadow-sm border border-black/5 text-center">
        <div
          className="w-12 h-12 rounded-xl mx-auto mb-4 flex items-center justify-center"
          style={{ backgroundColor: access.reason === 'cancelled' ? '#FEE2E2' : '#FEF3C7' }}
        >
          <span className="text-xl">{access.reason === 'cancelled' ? '✕' : '⏳'}</span>
        </div>
        <h1
          className="text-xl font-bold text-gray-900 mb-2"
          style={{ fontFamily: 'Manrope, sans-serif' }}
        >
          {title}
        </h1>
        <p className="text-sm text-gray-500 mb-2">{message}</p>
        {access.status && (
          <p className="text-xs text-gray-400 mb-6">
            Current status: <strong>{access.status}</strong>
          </p>
        )}
        <button
          type="button"
          onClick={() => signOut()}
          className="rounded-xl px-6 py-2.5 text-sm font-semibold text-white"
          style={{ backgroundColor: '#1B3B2F', fontFamily: 'Manrope, sans-serif' }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
