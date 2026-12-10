// Pure helpers for the feedbag window: no herdr calls and no drawing. main.js imports them.

// "resets_at" → local "yyyy-mm-dd hh:mm"; the raw value is shown when it does not parse.
export function resetText(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  const p = (n) => String(n).padStart(2, "0");
  return "resets " + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
}
