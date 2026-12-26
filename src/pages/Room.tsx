import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { joinChannel, type AgoraHandles } from "../lib/agora";
import type { AcceptResponse } from "../types";

export default function Room() {
  const { id = "" } = useParams();
  const nav = useNavigate();

  const [data, setData] = useState<AcceptResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [videoNote, setVideoNote] = useState<string>("Ulanmoqda...");
  const [score, setScore] = useState(70);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const localRef = useRef<HTMLDivElement>(null);
  const remoteRef = useRef<HTMLDivElement>(null);

  const isDev = data?.agora_app_id === "DEV_APP_ID";

  // Load the session: candidate context + a fresh, channel-scoped Agora token.
  useEffect(() => {
    let active = true;
    api
      .session(id)
      .then((d) => active && setData(d))
      .catch((e) => active && setError(e instanceof ApiError ? e.message : "Sessiya yuklanmadi"));
    return () => {
      active = false;
    };
  }, [id]);

  // Join the Agora channel only when real credentials are configured.
  useEffect(() => {
    if (!data || isDev) return;
    let handles: AgoraHandles | null = null;
    let cancelled = false;
    let peerHere = false;
    (async () => {
      try {
        handles = await joinChannel({
          appId: data.agora_app_id,
          channel: data.channel,
          token: data.agora_token,
          uid: data.uid,
          localEl: localRef.current!,
          remoteEl: remoteRef.current!,
          onPeer: (present) => {
            peerHere = present;
            setVideoNote(present ? "" : "Nomzod xonadan chiqdi");
          },
        });
        if (cancelled) await handles.leave();
        else if (!peerHere) setVideoNote("Nomzod ulanishi kutilmoqda...");
      } catch (e) {
        if (!cancelled) setVideoNote(e instanceof Error ? e.message : "Video ulanmadi");
      }
    })();
    return () => {
      cancelled = true;
      handles?.leave().catch(() => undefined);
    };
  }, [data, isDev]);

  const submit = async () => {
    setSubmitting(true);
    try {
      await api.submitScore(id, score, notes);
      nav("/");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Baho saqlanmadi");
      setSubmitting(false);
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">{error}</p>
        <button onClick={() => nav("/")} className="mt-4 rounded-lg border border-slate-700 px-4 py-2 text-sm">
          ← Navbatga qaytish
        </button>
      </div>
    );
  }

  if (!data) {
    return <div className="px-4 py-16 text-center text-slate-500">Yuklanmoqda...</div>;
  }

  const c = data.candidate;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">Baholash xonasi</h1>
        <button onClick={() => nav("/")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
          ← Navbat
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Video / Agora */}
        <section>
          <div className="relative aspect-video overflow-hidden rounded-2xl border border-slate-800 bg-black">
            <div ref={remoteRef} className="absolute inset-0" />
            <div ref={localRef} className="absolute bottom-3 right-3 h-28 w-40 overflow-hidden rounded-lg border border-slate-700 bg-slate-900" />
            {(isDev || videoNote) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center">
                <div className="text-5xl">🎥</div>
                {isDev ? (
                  <>
                    <p className="text-sm text-slate-300">Agora DEV rejimi</p>
                    <p className="max-w-md px-6 text-xs text-slate-500">
                      Haqiqiy video uchun backend <code>.env</code> da AGORA_APP_ID va
                      APP_CERTIFICATE ni sozlang. Token muzokarasi quyida ko'rsatilgan.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-400">{videoNote}</p>
                )}
              </div>
            )}
          </div>
          {/* Ephemeral token lifecycle — proves the negotiation, even in dev. */}
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500">
            <div className="rounded-lg border border-slate-800 px-3 py-2">
              <span className="text-slate-600">Kanal</span>
              <div className="truncate font-mono text-slate-300">{data.channel}</div>
            </div>
            <div className="rounded-lg border border-slate-800 px-3 py-2">
              <span className="text-slate-600">UID</span>
              <div className="font-mono text-slate-300">{data.uid}</div>
            </div>
            <div className="col-span-2 rounded-lg border border-slate-800 px-3 py-2">
              <span className="text-slate-600">RTC token (efemerial)</span>
              <div className="truncate font-mono text-slate-300">{data.agora_token}</div>
            </div>
          </div>
        </section>

        {/* Candidate context + evaluation */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h2 className="text-lg font-semibold">{c.candidate_name}</h2>
            <p className="text-sm text-slate-400">{c.major}</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Stat label="Daraja" value={c.candidate_level} />
              <Stat label="Javob vaqti (o'rtacha)" value={c.average_answer_sec === null ? "—" : `${c.average_answer_sec} s`} />
              <Stat label="O'quv bali" value={String(c.learning_score)} />
              <Stat label="Umumiy bal" value={String(c.aggregate_score)} />
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <h3 className="mb-3 font-semibold">Baholash</h3>
            <label className="mb-1 flex items-center justify-between text-sm text-slate-400">
              <span>Intervyu bali</span>
              <span className="font-mono text-lg text-brand">{score}</span>
            </label>
            <input
              type="range"
              min={0}
              max={100}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-full accent-brand"
            />
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Tekshiruvchi izohlari (kommunikatsiya, texnik chuqurlik...)"
              className="mt-4 w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-brand"
            />
            <button
              onClick={submit}
              disabled={submitting}
              className="mt-4 w-full rounded-lg bg-brand px-4 py-2 font-medium text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {submitting ? "Saqlanmoqda..." : "Bahoni yuborish"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-950/60 px-3 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-200">{value}</dd>
    </div>
  );
}
