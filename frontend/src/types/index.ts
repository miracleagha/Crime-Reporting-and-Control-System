// User types
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  phone_number?: string;
  department?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface SignupData {
  email: string;
  full_name: string;
  password: string;
  phone_number?: string;
  department?: string;
}

// Report types
export type CrimeType = 'violence' | 'non_violence';
export type ReportStatus = 'unseen' | 'viewed' | 'under_review' | 'resolved';

export interface MediaFile {
  file_name: string;
  file_path: string;
  file_type: 'image' | 'video';
  mime_type: string;
  file_size: number;
  uploaded_at: string;
}

export interface ReportCreate {
  crime_type: CrimeType;
  description: string;
  incident_date: string;
  incident_time: string;
  location: string;
  latitude?: number;
  longitude?: number;
}

export interface Report {
  id: string;
  reporter_id: string;
  reporter_email: string;
  reporter_name: string;
  crime_type: CrimeType;
  description: string;
  incident_date: string;
  incident_time: string;
  location: string;
  latitude?: number;
  longitude?: number;
  status: ReportStatus;
  admin_notes?: string;
  judgment_report?: string;
  lessons_learned?: string;
  reviewed_by?: string;
  reviewed_by_name?: string;
  reviewed_at?: string;
  media_files: MediaFile[];
  created_at: string;
  updated_at: string;
}

export interface ReportListItem {
  id: string;
  crime_type: CrimeType;
  description: string;
  incident_date: string;
  location: string;
  status: ReportStatus;
  reporter_name: string;
  created_at: string;
}

export interface StatusUpdate {
  status: ReportStatus;
  admin_notes?: string;
}

export interface JudgmentUpdate {
  judgment_report: string;
  lessons_learned?: string;
}

// Crime Control Measures
export interface CrimeControlMeasure {
  id: string;
  title: string;
  description: string;
  implemented_date: string;
  effectiveness_notes?: string;
  report_id?: string;
  report_summary?: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export interface CrimeControlCreate {
  title: string;
  description: string;
  implemented_date: string;
  effectiveness_notes?: string;
  report_id?: string;
}

// Dashboard Stats
export interface DashboardStats {
  total_reports: number;
  unseen_reports: number;
  viewed_reports: number;
  under_review_reports: number;
  resolved_reports: number;
  total_users: number;
  reports_this_month: number;
}

// Filter types
export interface ReportFilters {
  status_filter?: string;
  crime_type?: string;
  date_from?: string;
  date_to?: string;
  location?: string;
  reporter_name?: string;
}
