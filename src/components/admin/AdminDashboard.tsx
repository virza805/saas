import { useAuth } from '../../context/AuthContext';

export default function AdminDashboard() {
  const { profile, institution } = useAuth();
  const slotsUsed = institution?.total_employees ?? 0;
  const slotsLimit = institution?.employee_limit ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Welcome, {profile?.full_name ?? 'Admin'}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {institution?.institute_name ?? 'Your institution'} — HR management dashboard
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Employees" value={`${slotsUsed} / ${slotsLimit || '—'}`} hint="Registered + Active" />
        <StatCard label="Attendance" value="—" hint="Phase 3" />
        <StatCard label="Leave pending" value="—" hint="Phase 3" />
        <StatCard label="Payroll" value="—" hint="Phase 4" />
      </div>

      {slotsLimit === 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          Your employee limit is 0. Contact Super Admin to assign slots before registering employees.
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-black/5">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
        {value}
      </p>
      <p className="text-xs text-gray-400 mt-2">{hint}</p>
    </div>
  );
}
