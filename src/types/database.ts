import type {
  SessionCategory,
  SessionStatus,
  TaskPriority,
  TaskStatus,
} from '../constants/app';

export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientRecord {
  id: string;
  client_code: string;
  full_name: string;
  email: string | null;
  contact_number: string | null;
  wellness_category: string;
  status: 'active' | 'inactive' | 'paused';
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SpecialistProfile {
  id: string;
  profile_id: string;
  specialist_code: string;
  specialization: string;
  availability: string;
  status: 'active' | 'inactive' | 'on_leave';
  created_at: string;
  updated_at: string;
}

export interface WellnessSession {
  id: string;
  session_code: string;
  client_id: string;
  specialist_profile_id: string;
  category: SessionCategory;
  session_date: string;
  start_time: string;
  end_time: string;
  status: SessionStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface OperationalTask {
  id: string;
  task_code: string;
  title: string;
  description: string | null;
  assigned_to: string | null;
  department_id: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  action: string;
  target_table: string;
  target_id: string | null;
  outcome: 'success' | 'denied' | 'failure';
  metadata: Record<string, unknown>;
  created_at: string;
}
