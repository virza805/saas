import React from 'react';
import { useAuth } from '../context/AuthContext';
import type { HrmModule } from '../types/hrm';

interface SidebarProps {
  active: HrmModule;
  onNavigate: (path: string) => void;
  onLogout: () => void;
}

interface NavItem {
  id: HrmModule;
  label: string;
  icon: React.ReactNode;
}

const iconClass = 'w-5 h-5';

function DashboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={iconClass}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={iconClass}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className={iconClass}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function navForRole(role: string | undefined): NavItem[] {
  if (role === 'super_admin') {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
      { id: 'institutions', label: 'Institutions', icon: <UsersIcon /> },
    ];
  }
  if (role === 'employee') {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
      { id: 'attendance', label: 'Attendance', icon: <CalendarIcon /> },
      { id: 'work-summary', label: 'Work Summary', icon: <CalendarIcon /> },
      { id: 'leave', label: 'Leave', icon: <CalendarIcon /> },
    ];
  }
  return [
    { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon /> },
    { id: 'employees', label: 'Employees', icon: <UsersIcon /> },
    { id: 'attendance', label: 'Attendance', icon: <CalendarIcon /> },
    { id: 'leave', label: 'Leave', icon: <CalendarIcon /> },
    { id: 'payroll', label: 'Payroll', icon: <CalendarIcon /> },
    { id: 'expenses', label: 'Expenses', icon: <CalendarIcon /> },
    { id: 'reports', label: 'Reports', icon: <CalendarIcon /> },
    { id: 'import-export', label: 'Import/Export', icon: <CalendarIcon /> },
  ];
}

export default function Sidebar({ active, onNavigate, onLogout }: SidebarProps) {
  const { user, profile, institution } = useAuth();

  const navItems = navForRole(profile?.role);
  const displayName = profile?.full_name ?? user?.email?.split('@')[0] ?? 'User';
  const subtitle =
    profile?.role === 'super_admin'
      ? 'Super Admin'
      : profile?.role === 'employee'
        ? 'Employee'
        : institution?.institute_name ?? 'Admin';

  const initials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2);

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-64 flex flex-col z-30"
      style={{ backgroundColor: '#1B3B2F' }}
    >
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/10">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: '#E8651C' }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} className="w-5 h-5">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <div>
          <p className="font-display font-800 text-white text-lg leading-tight" style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 800 }}>
            HRM
          </p>
          <p className="text-xs text-white/50 leading-tight">Human Resources</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-xs uppercase tracking-widest text-white/30 px-3 mb-3 font-semibold">
          Main Menu
        </p>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(`/${item.id}`)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              active === item.id ? 'text-white' : 'text-white/55 hover:text-white hover:bg-white/8'
            }`}
            style={active === item.id ? { backgroundColor: '#E8651C' } : {}}
          >
            {item.icon}
            <span style={{ fontFamily: 'Inter, sans-serif' }}>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <button
          type="button"
          onClick={() => onNavigate('/profile')}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
            active === 'profile' ? 'bg-white/15' : 'bg-white/8 hover:bg-white/12'
          }`}
        >
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
          ) : (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{ backgroundColor: '#E8651C', fontFamily: 'Manrope, sans-serif' }}
            >
              {initials}
            </div>
          )}
          <div className="min-w-0 text-left">
            <p className="text-white text-sm font-semibold truncate" style={{ fontFamily: 'Manrope, sans-serif' }}>
              {displayName}
            </p>
            <p className="text-white/40 text-xs truncate">{subtitle}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-white/50 hover:text-white hover:bg-white/8 text-xs font-medium transition-colors"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
