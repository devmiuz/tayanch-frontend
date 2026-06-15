import { useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, tokenStore } from "../lib/api";
import { useAuth } from "../auth";

// Uzbek mobile numbers: a fixed +998 country code + 9 national digits,
// displayed grouped as  91 123 45 67  (2-3-2-2).
function formatNational(d: string): string {
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
}

export default function Login() {
  const [nat, setNat] = useState("900000000"); // national part only; +998 is fixed
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const nav = useNavigate();
  const { setAuthed } = useAuth();

  const phoneValid = nat.length === 9;
  const passwordValid = password.length >= 1;
  const canSubmit = phoneValid && passwordValid && !loading;

  const onPhone = (e: ChangeEvent<HTMLInputElement>) => {
    let d = e.target.value.replace(/\D/g, "");
    if (d.length > 9 && d.startsWith("998")) d = d.slice(3); // tolerate a pasted full number
    setNat(d.slice(0, 9));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    setError(null);
    if (!phoneValid || !passwordValid) return;
    setLoading(true);
    try {
      const res = await api.login("+998" + nat, password); // send canonical, unspaced number
      tokenStore.set(res.access_token);
      setAuthed(true);
      nav("/");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Kirishda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  const inputBase = "rounded-lg border bg-slate-950 outline-none focus-within:border-brand";

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="text-3xl font-bold tracking-tight text-brand">Tayanch</div>
          <p className="mt-1 text-sm text-slate-400">Tekshiruvchi paneli</p>
        </div>
        <form onSubmit={submit} noValidate className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 shadow-xl">
          {/* Phone — +998 is a fixed, non-editable prefix; only the 9 national digits are typed */}
          <div>
            <label htmlFor="phone" className="mb-1 block text-sm text-slate-400">Telefon raqami</label>
            <div className={`flex items-center px-3 py-2 ${inputBase} ${touched && !phoneValid ? "border-red-500/60" : "border-slate-700"}`}>
              <span className="select-none pr-2 text-slate-300">+998</span>
              <input
                id="phone"
                value={formatNational(nat)}
                onChange={onPhone}
                onBlur={() => setTouched(true)}
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="91 123 45 67"
                className="w-full flex-1 bg-transparent text-slate-100 outline-none placeholder:text-slate-600"
              />
            </div>
            {touched && !phoneValid && (
              <p className="mt-1 text-xs text-red-400">To'liq raqam kiriting — 9 ta raqam</p>
            )}
          </div>

          {/* Password with show/hide */}
          <div>
            <label htmlFor="password" className="mb-1 block text-sm text-slate-400">Parol</label>
            <div className={`relative flex items-center ${inputBase} ${touched && !passwordValid ? "border-red-500/60" : "border-slate-700"}`}>
              <input
                id="password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched(true)}
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full bg-transparent px-3 py-2 pr-11 text-slate-100 outline-none placeholder:text-slate-600"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                tabIndex={-1}
                aria-label={showPw ? "Parolni yashirish" : "Parolni ko'rsatish"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-200"
              >
                {showPw ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {touched && !passwordValid && <p className="mt-1 text-xs text-red-400">Parolni kiriting</p>}
          </div>

          {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full rounded-lg bg-brand px-4 py-2 font-medium text-white transition hover:bg-brand-dark disabled:opacity-50"
          >
            {loading ? "Kirilmoqda..." : "Kirish"}
          </button>
          <p className="text-center text-xs text-slate-500">Demo: +998 90 000 00 00 / Interview2026!</p>
        </form>
      </div>
    </div>
  );
}

function Eye() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOff() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9.9 4.2A11 11 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-3.2 4.1M6.7 6.7A18 18 0 0 0 2 11s3.5 7 10 7a11 11 0 0 0 4.1-.8" />
      <path d="m3 3 18 18" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  );
}
