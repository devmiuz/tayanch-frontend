// Uzbek mobile numbers: a fixed +998 country code + 9 national digits,
// displayed grouped as  91 123 45 67  (2-3-2-2).
export function formatNational(d: string): string {
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
}

export function nationalDigits(typed: string): string {
  const d = typed.replace(/\D/g, "");
  return (d.length > 9 && d.startsWith("998") ? d.slice(3) : d).slice(0, 9); // tolerate a pasted full number
}
