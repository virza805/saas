import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  createEmployee,
  fetchEmployees,
  updateEmployeeStatus,
} from '../../services/identity';
import type { Employee, LifecycleStatus } from '../../types/hrm';

const STATUS_OPTIONS: LifecycleStatus[] = ['Registered', 'Active', 'Passed', 'Cancelled'];

function StatusBadge({ status }: { status: LifecycleStatus }) {
  const colors: Record<LifecycleStatus, string> = {
    Active: 'bg-green-100 text-green-800',
    Passed: 'bg-amber-100 text-amber-800',
    Cancelled: 'bg-red-100 text-red-800',
    Registered: 'bg-gray-100 text-gray-700',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${colors[status]}`}>
      {status}
    </span>
  );
}

export default function EmployeesView() {
  const { user, institution, refreshProfile } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const slotsUsed = employees.filter((e) => ['Registered', 'Active'].includes(e.status)).length;
  const slotsLimit = institution?.employee_limit ?? 0;
  const canAdd = slotsLimit > 0 && slotsUsed < slotsLimit;

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const rows = await fetchEmployees(user.id);
    setEmployees(rows);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !institution) return;
    setSubmitting(true);
    setError(null);
    const { error: err } = await createEmployee(institution.id, user.id, {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      designation: designation.trim() || undefined,
    });
    setSubmitting(false);
    if (err) {
      setError(err);
      return;
    }
    setFullName('');
    setEmail('');
    setPhone('');
    setDesignation('');
    setShowForm(false);
    await load();
    await refreshProfile();
  };

  const handleStatusChange = async (employeeId: string, status: LifecycleStatus) => {
    const { error: err } = await updateEmployeeStatus(employeeId, status);
    if (err) setError(err);
    else await load();
  };

  if (loading) {
    return <p className="text-sm text-gray-500">Loading employees…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Employees
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            {slotsUsed} of {slotsLimit || '—'} slots used
          </p>
        </div>
        <button
          type="button"
          disabled={!canAdd}
          onClick={() => setShowForm((v) => !v)}
          className="rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          style={{ backgroundColor: '#E8651C', fontFamily: 'Manrope, sans-serif' }}
        >
          {showForm ? 'Cancel' : 'Add employee'}
        </button>
      </div>

      {!canAdd && slotsLimit > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
          Employee limit reached. Contact Super Admin to increase your limit.
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && canAdd && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl p-6 shadow-sm border border-black/5 space-y-4"
        >
          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-900">Register employee</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" value={fullName} onChange={setFullName} required />
            <Field label="Email (login ID)" value={email} onChange={setEmail} type="email" required />
            <Field label="Phone" value={phone} onChange={setPhone} />
            <Field label="Designation" value={designation} onChange={setDesignation} />
          </div>
          <p className="text-xs text-gray-400">
            Employee login account creation (auth user) will be added in Phase 2. Record is stored in Supabase now.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl px-6 py-2 text-sm font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: '#1B3B2F' }}
          >
            {submitting ? 'Saving…' : 'Register employee'}
          </button>
        </form>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-black/5 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black/5 bg-gray-50/80">
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Email</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Designation</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Change status</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No employees yet.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id} className="border-b border-black/5">
                  <td className="px-4 py-3 font-medium">{emp.full_name}</td>
                  <td className="px-4 py-3 text-gray-500">{emp.email}</td>
                  <td className="px-4 py-3">{emp.designation ?? '—'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={emp.status} />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={emp.status}
                      onChange={(e) =>
                        handleStatusChange(emp.id, e.target.value as LifecycleStatus)
                      }
                      className="rounded-lg border border-black/10 px-2 py-1 text-xs"
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
        {label}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-black/10 px-4 py-2.5 text-sm"
      />
    </div>
  );
}
