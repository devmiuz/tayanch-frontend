import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../auth";
import type { AuditEntry, FraudEvent, QuestionReport } from "../types";

const STATUS: Record<FraudEvent["status"], { text: string; style: string }> = {
  NEW: { text: "Yangi", style: "bg-amber-500/15 text-amber-400" },
  CONFIRMED: { text: "Tasdiqlangan", style: "bg-red-500/15 text-red-400" },
  DISMISSED: { text: "Rad etilgan", style: "bg-slate-700 text-slate-300" },
};

const OWNER: Record<FraudEvent["owner_answer"], string> = {
  "": "",
  MINE: "Hisob egasi: bu men edim",
  NOT_MINE: "Hisob egasi: bu men emas",
};

const VALUES: Record<string, string> = {
  PENDING: "Kutilmoqda",
  ACCEPTED: "Qabul qilingan",
  REJECTED: "Rad etilgan",
  ACTIVE: "Faol",
  BLOCKED: "Bloklangan",
  NEW: "Yangi",
  CONFIRMED: "Tasdiqlangan",
  DISMISSED: "Rad etilgan",
};

const riskStyle = (score: number) =>
  score >= 70 ? "bg-red-500/15 text-red-400" : score >= 40 ? "bg-amber-500/15 text-amber-400" : "bg-slate-700 text-slate-300";

/** The server sends UTC. */
const localTime = (utc: string) =>
  new Date(utc.replace(" ", "T") + "Z").toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });

const button = "whitespace-nowrap rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50";

export default function Security() {
  const [events, setEvents] = useState<FraudEvent[] | null>(null);
  const [reports, setReports] = useState<QuestionReport[]>([]);
  const [changes, setChanges] = useState<AuditEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { logout } = useAuth();

  const load = useCallback(async () => {
    try {
      const [fraud, questions, log] = await Promise.all([api.fraudEvents(), api.questionReports(), api.auditLog()]);
      setEvents(fraud);
      setReports(questions);
      setChanges(log);
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return logout();
      setError(e instanceof ApiError ? e.message : "Yuklashda xatolik");
    }
  }, [logout]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await load();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Amal bajarilmadi");
    } finally {
      setBusy(false);
    }
  };

  const setBlocked = (e: FraudEvent) => {
    const question = e.blocked
      ? `${e.user_name} hisobidan blok olib tashlansinmi?`
      : `${e.user_name} hisobi bloklansinmi? Foydalanuvchi tizimga kira olmaydi.`;
    if (e.user_id && window.confirm(question)) run(() => api.setBlocked(e.user_id!, !e.blocked));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shubhali holatlar</h1>
          <p className="text-sm text-slate-400">Oxirgi 30 kun · tizim hech kimni o'zi bloklamaydi, qarorni siz qabul qilasiz</p>
        </div>
        <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Chiqish</button>
      </header>

      {error && <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Hodisa</th>
              <th className="px-4 py-3 font-medium">Foydalanuvchi</th>
              <th className="px-4 py-3 text-right font-medium">Xavf</th>
              <th className="px-4 py-3 font-medium">Holat</th>
              <th className="px-4 py-3 text-right font-medium">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {events?.length === 0 && (
              <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">Shubhali holatlar yo'q</td></tr>
            )}
            {events?.map((e) => (
              <tr key={e.id} className="align-top hover:bg-slate-900/40">
                <td className="max-w-md px-4 py-3">
                  <div className="font-medium">{e.title}</div>
                  <div className="text-slate-300">{e.detail}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {[localTime(e.created_at), e.ip, e.device].filter(Boolean).join(" · ")}
                  </div>
                  {e.owner_answer && (
                    <div className={`mt-1 text-xs ${e.owner_answer === "NOT_MINE" ? "text-red-400" : "text-emerald-400"}`}>{OWNER[e.owner_answer]}</div>
                  )}
                </td>
                <td className="px-4 py-3">
                  {e.user_name ?? "—"}
                  {e.user_id && <div className="text-xs text-slate-500">Umumiy xavf: {e.user_risk}/100</div>}
                  {e.blocked && <div className="text-xs text-red-400">Bloklangan</div>}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${riskStyle(e.score)}`}>{e.score}</span>
                </td>
                <td className="px-4 py-3">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${STATUS[e.status].style}`}>{STATUS[e.status].text}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {e.status === "NEW" && (
                      <>
                        <button onClick={() => run(() => api.reviewFraud(e.id, "confirm"))} disabled={busy} className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-dark disabled:opacity-50">Tasdiqlash</button>
                        <button onClick={() => run(() => api.reviewFraud(e.id, "dismiss"))} disabled={busy} className={button}>Rad etish</button>
                      </>
                    )}
                    {e.user_id && (
                      <button onClick={() => setBlocked(e)} disabled={busy} className={button}>{e.blocked ? "Blokdan chiqarish" : "Bloklash"}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-xl font-bold">O'zgarishlar jurnali</h2>
      <p className="mb-3 text-sm text-slate-400">Oxirgi 200 ta yozuv · yozuvlarni tahrirlab yoki o'chirib bo'lmaydi</p>
      <div className="max-h-96 overflow-auto rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-slate-900 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Kim</th>
              <th className="px-4 py-3 font-medium">Nima</th>
              <th className="px-4 py-3 font-medium">Eski → yangi</th>
              <th className="px-4 py-3 font-medium">Kimga tegishli</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {changes.length === 0 && (
              <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">Hali o'zgarish bo'lmagan</td></tr>
            )}
            {changes.map((c) => (
              <tr key={c.id} className="align-top">
                <td className="px-4 py-3">
                  {c.actor}
                  <div className="text-xs text-slate-500">{localTime(c.created_at)} · {c.ip}</div>
                </td>
                <td className="px-4 py-3">{c.action}</td>
                <td className="px-4 py-3 text-slate-300">
                  {VALUES[c.old] ?? (c.old || "—")} → <span className="font-medium text-slate-100">{VALUES[c.new] ?? (c.new || "—")}</span>
                </td>
                <td className="px-4 py-3">{c.subject || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-10 text-xl font-bold">Savollar ustidan shikoyatlar</h2>
      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Savol</th>
              <th className="px-4 py-3 font-medium">Shikoyat</th>
              <th className="px-4 py-3 font-medium">Kimdan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {reports.length === 0 && (
              <tr><td colSpan={3} className="px-4 py-10 text-center text-slate-500">Shikoyatlar yo'q</td></tr>
            )}
            {reports.map((r) => (
              <tr key={r.question_id + r.user_name + r.created_at} className="align-top">
                <td className="max-w-md px-4 py-3">
                  {r.question || "—"}
                  <div className="text-xs text-slate-500">{r.question_id}</div>
                </td>
                <td className="px-4 py-3 text-slate-300">{r.reason}</td>
                <td className="px-4 py-3">
                  {r.user_name}
                  <div className="text-xs text-slate-500">{localTime(r.created_at)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
