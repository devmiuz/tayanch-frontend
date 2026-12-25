import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, fetchFile } from "../lib/api";
import { useAuth } from "../auth";
import type { Vacancy } from "../types";

const TYPES = ["Toʻliq stavka", "Masofaviy", "Gibrid"];
const CATEGORIES = ["Mobil ishlab chiqish", "Kiberxavfsizlik", "Backend", "Frontend", "Dizayn", "DevOps"];
const LEVELS = ["Junior", "Middle", "Senior"];

interface FormState {
  title: string;
  company: string;
  salary: string;
  location: string;
  type: string;
  category: string;
  level: string;
  tags: string;
  description: string;
  requirements: string;
}

const EMPTY: FormState = {
  title: "", company: "", salary: "", location: "Toshkent",
  type: TYPES[0], category: CATEGORIES[2], level: LEVELS[0],
  tags: "", description: "", requirements: "",
};

function toForm(v: Vacancy): FormState {
  return {
    title: v.title, company: v.company, salary: String(v.salary), location: v.location,
    type: v.type, category: v.category, level: v.level,
    tags: v.tags.join(", "), description: v.description, requirements: v.requirements.join(", "),
  };
}

export default function Vacancies() {
  const [rows, setRows] = useState<Vacancy[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [logo, setLogo] = useState<File | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vacancy | null>(null);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const { logout } = useAuth();

  const load = useCallback(async () => {
    try {
      setRows(await api.adminVacancies());
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        logout();
        return;
      }
      setError(e instanceof ApiError ? e.message : "Yuklashda xatolik");
    }
  }, [logout]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditId(null);
    setNotice(null);
    setForm({ ...EMPTY });
  };
  const openEdit = (v: Vacancy) => {
    setEditId(v.id);
    setNotice(null);
    setForm(toForm(v));
  };
  const closeForm = () => {
    setForm(null);
    setEditId(null);
    setLogo(null);
    setError(null);
  };
  const change = (k: keyof FormState, v: string) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    const payload = {
      title: form.title, company: form.company, salary: Number(form.salary), location: form.location,
      type: form.type, category: form.category, level: form.level,
      tags: form.tags.split(",").map((s) => s.trim()).filter(Boolean),
      description: form.description,
      requirements: form.requirements.split(",").map((s) => s.trim()).filter(Boolean),
    };
    try {
      const saved = editId ? await api.updateVacancy(editId, payload) : await api.createVacancy(payload);
      setEditId(saved.id); // if the logo is refused, saving again must not create a second vacancy
      if (logo) await api.uploadLogo(saved.id, logo);
      closeForm();
      await load();
      setNotice(editId ? "Maʼlumotlar muvaffaqiyatli tahrirlandi" : "Vakansiya muvaffaqiyatli eʼlon qilindi");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Saqlashda xatolik");
    } finally {
      setBusy(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.deleteVacancy(deleteTarget.id);
      setDeleteTarget(null);
      await load();
      setNotice("Vakansiya muvaffaqiyatli oʻchirildi");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "O'chirishda xatolik");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Vakansiyalar</h1>
          <p className="text-sm text-slate-400">Ish eʼlonlarini boshqarish</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => nav("/")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Navbat</button>
          <button onClick={() => nav("/applications")} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Arizalar</button>
          <button onClick={openCreate} className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-dark">Yangi vakansiya</button>
          <button onClick={logout} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">Chiqish</button>
        </div>
      </header>

      {notice && <p role="status" className="mb-4 rounded-lg bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">{notice}</p>}
      {error && !form && <p className="mb-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}

      <div className="overflow-hidden rounded-2xl border border-slate-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-900/80 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Lavozim</th>
              <th className="px-4 py-3 font-medium">Kompaniya</th>
              <th className="px-4 py-3 font-medium">Kategoriya</th>
              <th className="px-4 py-3 font-medium">Daraja</th>
              <th className="px-4 py-3 font-medium">Maosh</th>
              <th className="px-4 py-3 font-medium text-right">Amal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Vakansiyalar yo'q</td></tr>
            )}
            {rows.map((v) => (
              <tr key={v.id} className="hover:bg-slate-900/40">
                <td className="px-4 py-3 font-medium">{v.title}</td>
                <td className="px-4 py-3 text-slate-300">
                  <span className="flex items-center gap-2"><Logo url={v.logo_url} />{v.company}</span>
                </td>
                <td className="px-4 py-3 text-slate-300">{v.category}</td>
                <td className="px-4 py-3 text-slate-300">{v.level}</td>
                <td className="px-4 py-3 text-slate-300">{v.salary.toLocaleString("ru-RU")} UZS</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button onClick={() => openEdit(v)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800">Tahrirlash</button>
                    <button onClick={() => setDeleteTarget(v)} className="rounded-lg border border-red-500/40 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/10">O'chirish</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create / Edit modal */}
      {form && (
        <div className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-black/60 p-6">
          <form onSubmit={submit} className="my-6 w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="mb-4 text-lg font-semibold">{editId ? "Vakansiyani tahrirlash" : "Yangi vakansiya"}</h2>
            <div className="grid grid-cols-2 gap-3">
              <Field id="title" required label="Lavozim" value={form.title} onChange={(v) => change("title", v)} className="col-span-2" />
              <Field id="company" required label="Kompaniya" value={form.company} onChange={(v) => change("company", v)} />
              <Field id="salary" required type="number" label="Maosh (UZS)" value={form.salary} onChange={(v) => change("salary", v)} />
              <Field id="location" required label="Manzil" value={form.location} onChange={(v) => change("location", v)} />
              <Select id="type" label="Bandlik turi" value={form.type} options={TYPES} onChange={(v) => change("type", v)} />
              <Select id="category" label="Kategoriya" value={form.category} options={CATEGORIES} onChange={(v) => change("category", v)} />
              <Select id="level" label="Daraja" value={form.level} options={LEVELS} onChange={(v) => change("level", v)} />
              <Field id="tags" label="Teglar (vergul bilan)" value={form.tags} onChange={(v) => change("tags", v)} className="col-span-2" />
              <div className="col-span-2">
                <label htmlFor="description" className="mb-1 block text-sm text-slate-400">Tavsif</label>
                <textarea
                  id="description" rows={3} value={form.description}
                  onChange={(e) => change("description", e.target.value)}
                  className="w-full resize-none rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-brand"
                />
              </div>
              <Field id="requirements" required label="Talablar (vergul bilan)" value={form.requirements} onChange={(v) => change("requirements", v)} className="col-span-2" />
              <div className="col-span-2">
                <label htmlFor="logo" className="mb-1 block text-sm text-slate-400">Korxona logotipi (PNG, JPG yoki WebP, 2 MB gacha)</label>
                <input
                  id="logo" type="file" accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setLogo(e.target.files?.[0] ?? null)}
                  className="w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-slate-200"
                />
              </div>
            </div>
            {error && <p role="alert" className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={closeForm} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800">Bekor qilish</button>
              <button type="submit" disabled={busy} className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-dark disabled:opacity-50">Saqlash</button>
            </div>
          </form>
        </div>
      )}

      {/* Delete confirmation dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-6">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <h2 className="text-lg font-semibold">Vakansiyani o'chirish</h2>
            <p className="mt-2 text-sm text-slate-400">
              <span className="text-slate-200">{deleteTarget.title}</span> oʻchirilsinmi? Bu amalni qaytarib boʻlmaydi.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setDeleteTarget(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800">Bekor qilish</button>
              <button onClick={confirmDelete} disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50">O'chirish</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Logo({ url }: { url: string | null }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    let objectUrl: string | null = null;
    let active = true;
    fetchFile(url).then((u) => {
      objectUrl = u;
      if (active) setSrc(u);
      else URL.revokeObjectURL(u);
    }).catch(() => undefined);
    return () => {
      active = false;
      setSrc(null);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);
  return src ? <img src={src} alt="" className="h-6 w-6 rounded object-contain" /> : null;
}

function Field({ id, label, value, onChange, className = "", type = "text", required = false }: {
  id: string; label: string; value: string; onChange: (v: string) => void; className?: string;
  type?: "text" | "number"; required?: boolean;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm text-slate-400">{label}</label>
      <input
        id={id} type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-brand"
      />
    </div>
  );
}

function Select({ id, label, value, options, onChange }: {
  id: string; label: string; value: string; options: string[]; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm text-slate-400">{label}</label>
      <select
        id={id} value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-brand"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
