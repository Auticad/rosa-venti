// Preferenze di questo browser. In navigazione privata la memoria puo' mancare: l'app funziona lo stesso.
export function load<T>(key: string, fallback: T): T {
  try { const s = localStorage.getItem(`rosa-venti:${key}`); return s ? (JSON.parse(s) as T) : fallback } catch { return fallback }
}
export function save(key: string, value: unknown) {
  try { localStorage.setItem(`rosa-venti:${key}`, JSON.stringify(value)) } catch { /* memoria non disponibile */ }
}
