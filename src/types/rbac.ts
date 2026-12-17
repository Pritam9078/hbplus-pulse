import type { AccountStatus } from '../constants/app';

export interface Permission {
  id: string;
  key: string;
  module: string;
  label: string;
  description: string | null;
}

export interface Role {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  is_system: boolean;
  is_protected: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  department_id: string | null;
  department_name?: string | null;
  status: AccountStatus;
  requested_role_slug: string | null;
  approved_by: string | null;
  approved_at: string | null;
  email_verified: boolean;
  phone: string | null;
  date_of_birth: string | null;
  gender: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  professional_title: string | null;
  qualifications: string | null;
  certifications: string | null;
  years_experience: number | null;
  specializations: string | null;
  professional_bio: string | null;
  availability: string | null;
  working_hours: string | null;
  profile_completion_pct: number;
  is_profile_complete: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileCompletionInfo {
  user_id: string;
  completion_pct: number;
  missing_fields: string[];
  completed_sections: string[];
  updated_at?: string;
}

export interface AccessRequestRecord {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  requested_role_slug: 'coach' | 'nutritionist' | 'staff' | null;
  status: 'pending_email_verification' | 'pending_approval' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthContextUser {
  profile: UserProfile;
  roles: Role[];
  permissions: string[];
}
