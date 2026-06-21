import { useAuth } from '../../context/AuthContext';

export default function EmployeeDashboard() {
  const { profile, employeeRecord } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Welcome, {profile?.full_name ?? employeeRecord?.full_name ?? 'Employee'}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {employeeRecord?.designation ?? 'Employee'} — your workspace
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Today's attendance" value="—" hint="Phase 3" />
        <StatCard label="Work summary" value="—" hint="Phase 3" />
        <StatCard label="Leave balance" value="—" hint="Phase 3" />
      </div>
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
