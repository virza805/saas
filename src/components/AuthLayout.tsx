import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  footer: ReactNode;
}

export default function AuthLayout({ children, title, subtitle, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen flex" style={{ backgroundColor: '#F5F0E6' }}>
      <div
        className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12"
        style={{ backgroundColor: '#1B3B2F' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: '#E8651C' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2} className="w-5 h-5">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div>
            <p className="text-white text-xl font-bold" style={{ fontFamily: 'Manrope, sans-serif' }}>
              HRM
            </p>
            <p className="text-white/50 text-sm">Human Resources Platform</p>
          </div>
        </div>
        <div>
          <h2
            className="text-3xl font-bold text-white leading-tight mb-4"
            style={{ fontFamily: 'Manrope, sans-serif' }}
          >
            Manage your institution, employees, and HR operations in one place.
          </h2>
          <p className="text-white/60 text-sm leading-relaxed max-w-sm">
            Attendance, leave, payroll, and daily work reports — powered by your Google Workspace.
          </p>
        </div>
        <p className="text-white/30 text-xs">© HRM SaaS</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ backgroundColor: '#E8651C' }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={2.5} className="w-4 h-4">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </div>
            <span className="font-bold text-gray-900 text-lg" style={{ fontFamily: 'Manrope, sans-serif' }}>
              HRM
            </span>
          </div>

          <h1 className="text-2xl font-bold text-gray-900 mb-1" style={{ fontFamily: 'Manrope, sans-serif' }}>
            {title}
          </h1>
          <p className="text-gray-500 text-sm mb-8">{subtitle}</p>

          {children}

          <div className="mt-6 text-center text-sm text-gray-500">{footer}</div>
        </div>
      </div>
    </div>
  );
}

export function AuthLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-semibold hover:underline" style={{ color: '#E8651C' }}>
      {children}
    </Link>
  );
}
