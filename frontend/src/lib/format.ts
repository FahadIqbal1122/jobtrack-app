/** "2026-12-01" → "1 Dec 2026". Parsed by hand so the date never shifts by a timezone. */
export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

/** An ISO timestamp → local date and time. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export function formatSalary(min: number | null, max: number | null): string {
  const f = (n: number) => n.toLocaleString();
  if (min != null && max != null) return `${f(min)} – ${f(max)}`;
  if (min != null) return `from ${f(min)}`;
  if (max != null) return `up to ${f(max)}`;
  return '—';
}
