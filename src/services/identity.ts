import { supabase } from '../lib/supabase';
import type {
  AdminStatusRow,
  AdminWithInstitution,
  Employee,
  Institution,
  LifecycleStatus,
} from '../types/hrm';

export async function fetchLatestAdminStatus(adminId: string): Promise<AdminStatusRow | null> {
  const { data, error } = await supabase
    .from('admin_status')
    .select('*')
    .eq('admin_id', adminId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('fetchLatestAdminStatus:', error.message);
    return null;
  }
  return data as AdminStatusRow | null;
}

export async function fetchInstitutionByAdmin(adminId: string): Promise<Institution | null> {
  const { data, error } = await supabase
    .from('institutions')
    .select('*')
    .eq('admin_id', adminId)
    .maybeSingle();

  if (error) {
    console.error('fetchInstitutionByAdmin:', error.message);
    return null;
  }
  return data as Institution | null;
}

export async function fetchEmployeeByUserId(userId: string): Promise<Employee | null> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('fetchEmployeeByUserId:', error.message);
    return null;
  }
  return data as Employee | null;
}

export async function fetchAllAdmins(): Promise<AdminWithInstitution[]> {
  const { data: institutions, error: instError } = await supabase
    .from('institutions')
    .select('*')
    .order('created_at', { ascending: false });

  if (instError) {
    console.error('fetchAllAdmins institutions:', instError.message);
    return [];
  }

  const rows: AdminWithInstitution[] = [];

  for (const inst of institutions ?? []) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, avatar_url')
      .eq('id', inst.admin_id)
      .maybeSingle();

    const status = await fetchLatestAdminStatus(inst.admin_id);

    const { data: authData } = await supabase.auth.getUser();
    void authData;

    rows.push({
      institution_id: inst.id,
      admin_id: inst.admin_id,
      email: inst.contact_email ?? '',
      full_name: profile?.full_name ?? null,
      avatar_url: profile?.avatar_url ?? null,
      institute_name: inst.institute_name,
      institute_type: inst.institute_type,
      employee_limit: inst.employee_limit,
      total_employees: inst.total_employees,
      status: status?.status ?? 'Passed',
      created_at: inst.created_at,
    });
  }

  return rows;
}

export async function setAdminStatus(
  adminId: string,
  status: LifecycleStatus,
  note?: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('set_admin_status', {
    p_admin_id: adminId,
    p_status: status,
    p_note: note ?? null,
  });
  return { error: error?.message ?? null };
}

export async function setEmployeeLimit(
  institutionId: string,
  newLimit: number,
  note?: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('set_employee_limit', {
    p_institution_id: institutionId,
    p_new_limit: newLimit,
    p_note: note ?? null,
  });
  return { error: error?.message ?? null };
}

export async function fetchEmployees(adminId: string): Promise<Employee[]> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('admin_id', adminId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('fetchEmployees:', error.message);
    return [];
  }
  return (data ?? []) as Employee[];
}

export async function createEmployee(
  institutionId: string,
  adminId: string,
  input: {
    full_name: string;
    email: string;
    phone?: string;
    designation?: string;
    department?: string;
    employee_code?: string;
  },
): Promise<{ data: Employee | null; error: string | null }> {
  const { data, error } = await supabase
    .from('employees')
    .insert({
      institution_id: institutionId,
      admin_id: adminId,
      full_name: input.full_name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone ?? null,
      designation: input.designation ?? null,
      department: input.department ?? null,
      employee_code: input.employee_code ?? null,
      status: 'Registered',
    })
    .select()
    .single();

  return { data: (data as Employee) ?? null, error: error?.message ?? null };
}

export async function updateEmployeeStatus(
  employeeId: string,
  status: LifecycleStatus,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('employees')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', employeeId);
  return { error: error?.message ?? null };
}
