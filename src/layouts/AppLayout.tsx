import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import type { HrmModule } from '../types/hrm';

const moduleTitles: Record<string, string> = {
  dashboard: 'Dashboard',
  institutions: 'Institutions',
  employees: 'Employees',
  attendance: 'Attendance',
  leave: 'Leave',
  payroll: 'Payroll',
  expenses: 'Expenses',
  reports: 'Reports',
  'work-summary': 'Work Summary',
  'import-export': 'Import/Export',
  profile: 'Profile',
};

function pathToModule(pathname: string): HrmModule {
  const segment = pathname.replace(/^\//, '').split('/')[0] || 'dashboard';
  return (segment as HrmModule) || 'dashboard';
}

export default function AppLayout() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeModule = pathToModule(location.pathname);
  const title = moduleTitles[activeModule] ?? 'Dashboard';

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#F5F0E6' }}>
      {mobileOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-30 transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <Sidebar
          active={activeModule}
          onLogout={handleLogout}
          onNavigate={(path) => {
            navigate(path);
            setMobileOpen(false);
          }}
        />
      </div>

      <div className="lg:pl-64 min-h-screen">
        <div
          className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-black/8 sticky top-0 z-10"
          style={{ backgroundColor: '#F5F0E6' }}
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: '#1B3B2F' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} className="w-5 h-5">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <span className="font-bold text-gray-900" style={{ fontFamily: 'Manrope, sans-serif' }}>
            HRM
          </span>
          <span className="text-gray-500 text-sm ml-1">/ {title}</span>
        </div>

        <main className="p-4 lg:p-8 max-w-screen-2xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
