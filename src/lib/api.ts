import type {
  AcceptResponse, AuthResponse, InterviewRequest, SimpleStatus, Vacancy, VacancyInput,
} from "../types";

const BASE = (import.meta.env.VITE_API_BASE as string) || "http://localhost:8000";
const TOKEN_KEY = "tayanch_interviewer_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const tok = tokenStore.get();
  if (auth && tok) headers["Authorization"] = "Bearer " + tok;

  let resp: Response;
  try {
    resp = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Connection refused / offline — the backend is almost certainly not running.
    throw new ApiError(0, "Serverga ulanib bo'lmadi. Backend (:8000) ishga tushganini tekshiring.");
  }
  const text = await resp.text();
  const data = text ? JSON.parse(text) : null;
  if (!resp.ok) {
    if (resp.status === 401) tokenStore.clear();
    // FastAPI HTTPException -> {detail}; custom guards -> {message}.
    const msg = data?.detail || data?.message || resp.statusText;
    throw new ApiError(resp.status, msg);
  }
  return data as T;
}

export const api = {
  login: (phone_number: string, password: string) =>
    request<AuthResponse>("POST", "/api/v1/interviewer/login", { phone_number, password }, false),
  requests: () => request<InterviewRequest[]>("GET", "/api/v1/interviewer/requests"),
  accept: (id: string) => request<AcceptResponse>("POST", `/api/v1/interviewer/requests/${id}/accept`),
  reject: (id: string) => request<SimpleStatus>("POST", `/api/v1/interviewer/requests/${id}/reject`),
  session: (id: string) => request<AcceptResponse>("GET", `/api/v1/interviewer/sessions/${id}`),
  submitScore: (id: string, interview_score: number, notes: string) =>
    request<SimpleStatus>("POST", `/api/v1/interviewer/sessions/${id}/score`, { interview_score, notes }),

  // Admin vacancy management (Evaluator Portal)
  adminVacancies: () => request<Vacancy[]>("GET", "/api/v1/interviewer/vacancies"),
  createVacancy: (v: VacancyInput) => request<Vacancy>("POST", "/api/v1/interviewer/vacancies", v),
  updateVacancy: (id: string, v: VacancyInput) =>
    request<Vacancy>("PUT", `/api/v1/interviewer/vacancies/${id}`, v),
  deleteVacancy: (id: string) =>
    request<SimpleStatus>("DELETE", `/api/v1/interviewer/vacancies/${id}`),
};
