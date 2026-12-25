import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { useAuth } from "../auth";
import type { InterviewRequest } from "../types";

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-500/15 text-amber-400",
  ACCEPTED: "bg-emerald-500/15 text-emerald-400",
};

export default function Dashboard() {
  const [rows, setRows] = useState<InterviewRequest[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const nav = useNavigate();
  const { logout } = useAuth();

  const load = useCallback(async () => {
    try {
      setRows(await api.requests());
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof ApiError ? err.message : "Yuklashda xatolik");
    }
  }, [logout]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // live queue
    return () => clearInterval(t);
  }, [load]);

  const accept = async (id: string) => {
    setBusyId(id);
    try {
      await api.accept(id);
      nav(`/room/${id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Qabul qilishda xatolik");
      setBusyId(null);
    }
  };

  const reject = async (id: string) => {
    setBusyId(id);
    try {
      await api.reject(id);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Rad etishda xatolik");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sinov intervyusi so'rovlari</h1>
          <p className="text-sm text-slate-400">Jonli navbat · har 5 soniyada yangilanadi</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => nav("/applications")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Arizalar</button>
          <button onClick={() => nav("/vacancies")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
            Vakansiyalar
          </button>
          <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
            Chiqish
          </button>
        </div>
      </header>

      {error && <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Nomzod</th>
              <th className="px-4 py-3 font-medium">Mutaxassislik</th>
              <th className="px-4 py-3 font-medium">Daraja</th>
              <th className="px-4 py-3 font-medium text-right">O'quv</th>
              <th className="px-4 py-3 font-medium text-right">Umumiy</th>
              <th className="px-4 py-3 font-medium">Holat</th>
              <th className="px-4 py-3 font-medium text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Hozircha so'rovlar yo'q
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.request_id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3 font-medium">{r.candidate_name}</td>
                <td className="px-4 py-3 text-slate-300">{r.major}</td>
                <td className="px-4 py-3 text-slate-300">{r.candidate_level}</td>
                <td className="px-4 py-3 text-right tabular-nums">{r.learning_score}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{r.aggregate_score}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_STYLE[r.status] ?? "bg-slate-700 text-slate-300"}`}>
                    {r.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => accept(r.request_id)}
                      disabled={busyId === r.request_id}
                      className="rounded-lg bg-brand px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-dark disabled:opacity-50"
                    >
                      {r.status === "ACCEPTED" ? "Xonaga kirish" : "Qabul qilish"}
                    </button>
                    {r.status === "PENDING" && (
                      <button
                        onClick={() => reject(r.request_id)}
                        disabled={busyId === r.request_id}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                      >
                        Rad etish
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
