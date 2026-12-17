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
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthContextUser {
  profile: UserProfile;
  roles: Role[];
  permissions: string[];
}
