import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { HrmModule } from '../types/hrm';
import AdminDashboard from '../components/admin/AdminDashboard';
import EmployeesView from '../components/admin/EmployeesView';
import EmployeeDashboard from '../components/employee/EmployeeDashboard';
import PlaceholderView from '../components/PlaceholderView';
import { SuperAdminDashboardWithStats } from '../components/super-admin/SuperAdminDashboard';
import InstitutionsView from '../components/super-admin/InstitutionsView';
import ProfilePage from '../pages/ProfilePage';

interface DashboardLayoutProps {
  module: HrmModule;
}

const SUPER_ADMIN_MODULES: HrmModule[] = ['dashboard', 'institutions', 'profile'];
const ADMIN_MODULES: HrmModule[] = [
  'dashboard',
  'employees',
  'attendance',
  'leave',
  'payroll',
  'expenses',
  'reports',
  'import-export',
  'profile',
];
const EMPLOYEE_MODULES: HrmModule[] = [
  'dashboard',
  'attendance',
  'work-summary',
  'leave',
  'profile',
];

export default function DashboardLayout({ module }: DashboardLayoutProps) {
  const { profile } = useAuth();
  const role = profile?.role ?? 'admin';

  const allowed =
    role === 'super_admin'
      ? SUPER_ADMIN_MODULES
      : role === 'employee'
        ? EMPLOYEE_MODULES
        : ADMIN_MODULES;

  if (!allowed.includes(module)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (module === 'profile') return <ProfilePage />;

  if (role === 'super_admin') {
    if (module === 'institutions') return <InstitutionsView />;
    return <SuperAdminDashboardWithStats />;
  }

  if (role === 'employee') {
    if (module === 'dashboard') return <EmployeeDashboard />;
    if (module === 'attendance') {
      return <PlaceholderView title="Attendance" phase="Smart Diary calendar — Phase 3" />;
    }
    if (module === 'work-summary') {
      return <PlaceholderView title="Work Summary" phase="Daily Work History — Phase 3" />;
    }
    if (module === 'leave') {
      return <PlaceholderView title="Leave" phase="Leave applications — Phase 3" />;
    }
  }

  if (module === 'dashboard') return <AdminDashboard />;
  if (module === 'employees') return <EmployeesView />;
  if (module === 'attendance') {
    return <PlaceholderView title="Attendance" phase="Manual logs + calendar — Phase 3" />;
  }
  if (module === 'leave') {
    return <PlaceholderView title="Leave Management" phase="Phase 3" />;
  }
  if (module === 'payroll') {
    return <PlaceholderView title="Payroll" phase="Phase 4" />;
  }
  if (module === 'expenses') {
    return <PlaceholderView title="Expenses" phase="Phase 3" />;
  }
  if (module === 'reports') {
    return <PlaceholderView title="Reports" phase="Phase 4" />;
  }
  if (module === 'import-export') {
    return <PlaceholderView title="Import / Export" phase="Phase 4" />;
  }

  return <Navigate to="/dashboard" replace />;
}
