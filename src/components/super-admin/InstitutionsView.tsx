import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchAllAdmins,
  setAdminStatus,
  setEmployeeLimit,
} from '../../services/identity';
import type { AdminWithInstitution, LifecycleStatus } from '../../types/hrm';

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

export default function InstitutionsView() {
  const { refreshProfile } = useAuth();
  const [admins, setAdmins] = useState<AdminWithInstitution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [limitInputs, setLimitInputs] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const rows = await fetchAllAdmins();
    setAdmins(rows);
    const limits: Record<string, string> = {};
    for (const row of rows) {
      limits[row.admin_id] = String(row.employee_limit);
    }
    setLimitInputs(limits);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (adminId: string, status: LifecycleStatus) => {
    const { error: err } = await setAdminStatus(adminId, status);
    if (err) setError(err);
    else await load();
  };

  const handleLimitSubmit = async (e: FormEvent, adminId: string, institutionId: string) => {
    e.preventDefault();
    const newLimit = parseInt(limitInputs[adminId] ?? '0', 10);
    if (Number.isNaN(newLimit) || newLimit < 0) {
      setError('Limit must be a non-negative number');
      return;
    }
    const { error: err } = await setEmployeeLimit(institutionId, newLimit);
    if (err) setError(err);
    else {
      setError(null);
      await load();
      await refreshProfile();
    }
  };

  if (loading) {
    return <p className="text-sm text-gray-500">Loading institutions…</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
          Institutions
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          Manage all admins, approval status, and employee limits.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-black/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/5 bg-gray-50/80">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Institution</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Admin</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Employees</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Limit</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                    No institutions registered yet.
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin.admin_id} className="border-b border-black/5 hover:bg-gray-50/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{admin.institute_name ?? '—'}</p>
                      <p className="text-xs text-gray-400">{admin.institute_type ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{admin.full_name ?? '—'}</p>
                      <p className="text-xs text-gray-400">{admin.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={admin.status} />
                    </td>
                    <td className="px-4 py-3">
                      {admin.total_employees} / {admin.employee_limit || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <form
                        className="flex items-center gap-2"
                        onSubmit={(e) =>
                          handleLimitSubmit(e, admin.admin_id, admin.institution_id)
                        }
                      >
                        <input
                          type="number"
                          min={0}
                          value={limitInputs[admin.admin_id] ?? '0'}
                          onChange={(e) =>
                            setLimitInputs((prev) => ({
                              ...prev,
                              [admin.admin_id]: e.target.value,
                            }))
                          }
                          className="w-20 rounded-lg border border-black/10 px-2 py-1 text-sm"
                        />
                        <button
                          type="submit"
                          className="text-xs font-semibold px-2 py-1 rounded-lg text-white"
                          style={{ backgroundColor: '#E8651C' }}
                        >
                          Set
                        </button>
                      </form>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={admin.status}
                        onChange={(e) =>
                          handleStatusChange(admin.admin_id, e.target.value as LifecycleStatus)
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
    </div>
  );
}
