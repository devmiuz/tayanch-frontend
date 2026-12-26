import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { api, ApiError } from "../lib/api";
import { formatNational, nationalDigits } from "../lib/phone";

/**
 * For a candidate who no longer has the app. Google Play requires such a page, and
 * that it names the app and says what is deleted, what is kept and for how long.
 * The 30 days are KEEP_DAYS on the server.
 */
export default function DeleteAccount() {
  const [nat, setNat] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code" | "done">("phone");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Tayanch – hisobni o'chirish";
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const phone = "+998" + nat;
      const res = step === "phone" ? await api.requestDeletion(phone) : await api.confirmDeletion(phone, code);
      setNote(res.message);
      setStep(step === "phone" ? "code" : "done");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Xatolik yuz berdi");
    } finally {
      setBusy(false);
    }
  };

  const field = "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none focus:border-brand disabled:opacity-60";

  return (
    <main className="mx-auto max-w-lg px-4 py-12 text-slate-300">
      <div className="text-3xl font-bold tracking-tight text-brand">Tayanch</div>
      <h1 className="mt-2 text-xl font-semibold text-slate-100">Hisobni o'chirish</h1>
      <p className="mt-3 text-sm">
        Bu sahifada Tayanch mobil ilovasidagi hisobingizni ilovaga kirmasdan o'chirasiz. Ilova telefoningizda bo'lsa,
        buni uning Profil bo'limida ham qilish mumkin.
      </p>

      <dl className="mt-6 space-y-3 text-sm">
        <div>
          <dt className="font-medium text-slate-100">Darhol</dt>
          <dd>Hisob yopiladi, barcha qurilmalarda sessiya tugaydi. Ish beruvchilar va mentorlar sizni, arizalaringizni va rezyumengizni boshqa ko'rmaydi.</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-100">30 kun ichida</dt>
          <dd>Ism, telefon raqami, yosh, kutilayotgan maosh, rezyume, arizalar, intervyu baholari, XP, test natijalari va kirishlar tarixi serverdan butunlay yo'q qilinadi.</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-100">Nima qoladi</dt>
          <dd>Xavfsizlik jurnalida ismsiz ichki raqam va amallar vaqti saqlanadi. Bu firibgarlikning oldini olish uchun kerak.</dd>
        </div>
      </dl>

      {step === "done" ? (
        <p role="status" className="mt-8 rounded-lg bg-brand/10 px-4 py-3 text-sm text-slate-100">{note}</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
          <div>
            <label htmlFor="phone" className="mb-1 block text-sm text-slate-400">Telefon raqami</label>
            <div className="flex items-center gap-2">
              <span className="select-none">+998</span>
              <input id="phone" value={formatNational(nat)} onChange={(e) => setNat(nationalDigits(e.target.value))}
                disabled={step === "code"} inputMode="numeric" autoComplete="tel-national" placeholder="91 123 45 67" className={field} />
            </div>
          </div>
          {step === "code" && (
            <div>
              <p className="mb-3 text-sm">{note}</p>
              <label htmlFor="code" className="mb-1 block text-sm text-slate-400">Tasdiqlash kodi</label>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric" autoComplete="one-time-code" className={field} />
            </div>
          )}
          {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
          {step === "phone" ? (
            <button disabled={busy || nat.length !== 9} className="w-full rounded-lg bg-brand px-4 py-2 font-medium text-white transition hover:bg-brand-dark disabled:opacity-50">
              Kod olish
            </button>
          ) : (
            <>
              <button disabled={busy || code.length !== 6} className="w-full rounded-lg bg-red-600 px-4 py-2 font-medium text-white transition hover:bg-red-700 disabled:opacity-50">
                Hisobimni o'chirish
              </button>
              <button type="button" onClick={() => { setStep("phone"); setCode(""); setError(null); }} className="w-full text-sm text-slate-400 hover:text-slate-200">
                Boshqa raqam yoki yangi kod
              </button>
            </>
          )}
        </form>
      )}
      <Link to="/privacy" className="mt-6 inline-block text-sm text-brand underline underline-offset-2">Maxfiylik siyosati</Link>
    </main>
  );
}
