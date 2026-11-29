export function norm(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9+#.\s]/g, " ").replace(/\s+/g, " ")
}

export function skillMatches(a: string, b: string): boolean {
  const na = norm(a)
  const nb = norm(b)
  if (!na || !nb) return false
  return na === nb || na.includes(nb) || nb.includes(na)
}
