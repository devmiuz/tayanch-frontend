import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../auth";
import type { Application } from "../types";

const STATUS: Record<Application["status"], { text: string; style: string }> = {
  PENDING: { text: "Kutilmoqda", style: "bg-amber-500/15 text-amber-400" },
  ACCEPTED: { text: "Qabul qilingan", style: "bg-emerald-500/15 text-emerald-400" },
  REJECTED: { text: "Rad etilgan", style: "bg-red-500/15 text-red-400" },
};

/** The server sends UTC. */
const localTime = (utc: string) =>
  new Date(utc.replace(" ", "T") + "Z").toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" });

export default function Applications() {
  const [rows, setRows] = useState<Application[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const nav = useNavigate();
  const { logout } = useAuth();

  const load = useCallback(async () => {
    try {
      setRows(await api.applications());
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return logout();
      setError(e instanceof ApiError ? e.message : "Yuklashda xatolik");
    }
  }, [logout]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (id: string, action: () => Promise<unknown>) => {
    setBusyId(id);
    try {
      await action();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Amal bajarilmadi");
    } finally {
      setBusyId(null);
    }
  };

  const decide = (a: Application, decision: "accept" | "reject") =>
    run(a.id, async () => {
      await api.decideApplication(a.id, decision);
      await load();
    });

  const download = (a: Application) =>
    run(a.id, async () => {
      const url = await api.applicationResume(a.id);
      const link = document.createElement("a");
      link.href = url;
      link.download = a.resume_filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Arizalar</h1>
          <p className="text-sm text-slate-400">Vakansiyalaringizga kelgan arizalar</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => nav("/")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Navbat</button>
          <button onClick={() => nav("/vacancies")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Vakansiyalar</button>
          <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Chiqish</button>
        </div>
      </header>

      {error && <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Nomzod</th>
              <th className="px-4 py-3 font-medium">Vakansiya</th>
              <th className="px-4 py-3 font-medium">Daraja</th>
              <th className="px-4 py-3 font-medium text-right">Umumiy</th>
              <th className="px-4 py-3 font-medium">Rezyume</th>
              <th className="px-4 py-3 font-medium">Holat</th>
              <th className="px-4 py-3 font-medium text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows?.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Hozircha arizalar yo'q</td></tr>
            )}
            {rows?.map((a) => (
              <tr key={a.id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3">
                  <div className="font-medium">{a.candidate_name}</div>
                  <div className="text-xs text-slate-500">{a.major} · {localTime(a.applied_at)}</div>
                </td>
                <td className="px-4 py-3 text-slate-300">{a.vacancy_title}</td>
                <td className="px-4 py-3 text-slate-300">{a.candidate_level}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{a.aggregate_score}</td>
                <td className="px-4 py-3">
                  <button onClick={() => download(a)} disabled={busyId === a.id} className="max-w-40 truncate text-brand hover:underline disabled:opacity-50">
                    {a.resume_filename}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${STATUS[a.status].style}`}>{STATUS[a.status].text}</span>
                </td>
                <td className="px-4 py-3">
                  {a.status === "PENDING" && (
                    <div className="flex justify-end gap-2">
                      <button onClick={() => decide(a, "accept")} disabled={busyId === a.id} className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-dark disabled:opacity-50">Qabul qilish</button>
                      <button onClick={() => decide(a, "reject")} disabled={busyId === a.id} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50">Rad etish</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
