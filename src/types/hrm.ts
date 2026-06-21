export type UserRole = 'super_admin' | 'admin' | 'employee';

export type LifecycleStatus = 'Registered' | 'Active' | 'Passed' | 'Cancelled';

export type SuperAdminModule = 'dashboard' | 'institutions' | 'profile';

export type AdminModule =
  | 'dashboard'
  | 'employees'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'expenses'
  | 'reports'
  | 'import-export'
  | 'profile';

export type EmployeeModule =
  | 'dashboard'
  | 'attendance'
  | 'work-summary'
  | 'leave'
  | 'profile';

export type HrmModule = SuperAdminModule | AdminModule | EmployeeModule;

export interface Institution {
  id: string;
  admin_id: string;
  institute_name: string | null;
  institute_type: string | null;
  logo_url: string | null;
  total_employees: number;
  employee_limit: number;
  contact_phone: string | null;
  contact_email: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminStatusRow {
  id: string;
  admin_id: string;
  status: LifecycleStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export interface Employee {
  id: string;
  institution_id: string;
  admin_id: string;
  user_id: string | null;
  employee_code: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  designation: string | null;
  department: string | null;
  join_date: string | null;
  status: LifecycleStatus;
  sheet_row_ref: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminWithInstitution {
  institution_id: string;
  admin_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  institute_name: string | null;
  institute_type: string | null;
  employee_limit: number;
  total_employees: number;
  status: LifecycleStatus;
  created_at: string;
}

export interface AccessState {
  allowed: boolean;
  reason?: 'pending_approval' | 'cancelled' | 'inactive' | 'unknown_role';
  status?: LifecycleStatus;
}
