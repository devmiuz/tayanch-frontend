import type {
  AcceptResponse, Application, AuditEntry, AuthResponse, FraudEvent, InterviewRequest, QuestionReport, SimpleStatus, Vacancy, VacancyInput,
} from "../types";

const BASE = (import.meta.env.VITE_API_BASE as string) || "http://localhost:8000";
const TOKEN_KEY = "tayanch_interviewer_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Which pages to show. The server checks the role of every request itself. */
export function isAdmin(): boolean {
  try {
    const payload = tokenStore.get()!.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role === "ADMIN";
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(method: string, path: string, body?: unknown, auth = true): Promise<T> {
  const headers: Record<string, string> = {};
  const isFile = body instanceof FormData;      // the browser sets the multipart header itself
  if (body !== undefined && !isFile) headers["Content-Type"] = "application/json";
  const tok = tokenStore.get();
  if (auth && tok) headers["Authorization"] = "Bearer " + tok;

  let resp: Response;
  try {
    resp = await fetch(BASE + path, {
      method,
      headers,
      body: isFile ? body : body !== undefined ? JSON.stringify(body) : undefined,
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
    // Validation errors (422) -> {detail: [{msg}, ...]}.
    const detail = Array.isArray(data?.detail)
      ? data.detail.map((d: { msg: string }) => d.msg.replace("Value error, ", "")).join(". ")
      : data?.detail;
    const msg = detail || data?.message || resp.statusText;
    throw new ApiError(resp.status, msg);
  }
  return data as T;
}

/** Files need the token too, so they are fetched and shown through an object URL. */
export async function fetchFile(path: string): Promise<string> {
  const resp = await fetch(BASE + path, { headers: { Authorization: "Bearer " + tokenStore.get() } });
  if (!resp.ok) throw new ApiError(resp.status, "Faylni yuklab bo'lmadi");
  return URL.createObjectURL(await resp.blob());
}

export const api = {
  login: (phone_number: string, password: string) =>
    request<AuthResponse>("POST", "/api/v1/interviewer/login", { phone_number, password }, false),
  logout: (token: string) => request<SimpleStatus>("POST", "/api/v1/interviewer/logout", { token }, false),
  requestDeletion: (phone_number: string) =>
    request<SimpleStatus>("POST", "/api/v1/account-deletion/request", { phone_number }, false),
  confirmDeletion: (phone_number: string, code: string) =>
    request<SimpleStatus>("POST", "/api/v1/account-deletion/confirm", { phone_number, code }, false),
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
  uploadLogo: (id: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Vacancy>("PUT", `/api/v1/interviewer/vacancies/${id}/logo`, form);
  },

  // Applications to the employer's own vacancies
  applications: () => request<Application[]>("GET", "/api/v1/interviewer/applications"),
  decideApplication: (id: string, decision: "accept" | "reject") =>
    request<SimpleStatus>("POST", `/api/v1/interviewer/applications/${id}/${decision}`),
  // Administrator
  fraudEvents: () => request<FraudEvent[]>("GET", "/api/v1/admin/fraud"),
  reviewFraud: (id: string, verdict: "confirm" | "dismiss") =>
    request<SimpleStatus>("POST", `/api/v1/admin/fraud/${id}/${verdict}`),
  setBlocked: (userId: string, blocked: boolean) =>
    request<SimpleStatus>("POST", `/api/v1/admin/users/${userId}/${blocked ? "block" : "unblock"}`),
  auditLog: () => request<AuditEntry[]>("GET", "/api/v1/admin/audit"),
  questionReports: () => request<QuestionReport[]>("GET", "/api/v1/admin/reports"),

  applicationResume: (id: string) => fetchFile(`/api/v1/interviewer/applications/${id}/resume`),
};
