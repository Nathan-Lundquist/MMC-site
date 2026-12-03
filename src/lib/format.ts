/**
 * Format a number (or Prisma Decimal) as USD currency string.
 * Returns "—" for null/undefined/NaN.
 */
export function formatCurrency(value: number | { toNumber?: () => number } | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const num = typeof value === "number" ? value : Number(value);
  if (isNaN(num)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(num);
}

/**
 * Format a date string or Date object as a short locale date.
 * Returns "—" for null/undefined.
 *
 * Reads the calendar day from the UTC components, not the server/browser's
 * local timezone. Work-order dates (crew days, payments, debris, etc.) are
 * stored as plain calendar days with no real timezone meaning — a
 * date-only value like "2025-11-24" is saved as UTC midnight, so reading
 * it back via local-time conversion can roll it back to the previous day
 * on a negative-UTC-offset server. Matches how the edit form reads the
 * same values back out (toISOString().slice(0,10)-style UTC extraction).
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Format a date string or Date object as a numeric M/D/YYYY date, UTC-based
 * for the same reason as formatDate() above.
 */
export function formatDateNumeric(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  return new Intl.DateTimeFormat("en-US", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Format a clock time (e.g. a crew day's start/end time) as "h:mm AM/PM".
 * UTC-based — see formatDate() above for why.
 */
export function formatTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = new Date(date);
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(d);
}

/**
 * Format a status enum value for display (replace underscores with spaces).
 */
export function formatStatus(status: string): string {
  return status.replace(/_/g, " ");
}
