export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  session_id: string;
  onboarded: boolean;
}

export interface InterviewRequest {
  request_id: string;
  candidate_name: string;
  major: string;
  aggregate_score: number;
  learning_score: number;
  interview_score: number;
  candidate_level: string;
  focus_time: string;
  status: string;
  requested_at: string;
}

export interface AcceptResponse {
  session_id: string;
  channel: string;
  agora_token: string;
  agora_app_id: string;
  uid: number;
  candidate: InterviewRequest;
}

export interface SimpleStatus {
  status: string;
  message: string;
}

export interface Vacancy {
  id: string;
  title: string;
  company: string;
  salary: number;
  location: string;
  type: string;
  category: string;
  level: string;
  tags: string[];
  description: string;
  requirements: string[];
  logo_url: string | null;
  posted_at: string;
  is_applied: boolean;
}

export interface VacancyInput {
  title: string;
  company: string;
  salary: number;
  location: string;
  type: string;
  category: string;
  level: string;
  tags: string[];
  description: string;
  requirements: string[];
}

export interface Application {
  id: string;
  vacancy_title: string;
  candidate_name: string;
  major: string;
  candidate_level: string;
  aggregate_score: number;
  resume_filename: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  applied_at: string;
}
