// Dates of workouts are whole days ("YYYY-MM-DD"), counted in Israel time.
// In the database they are stored as a DATE (midnight UTC of that day).

export const MONTHS = [
  "ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני",
  "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר",
];

// Fixed training days, as in the first version: 0 = Sunday ... 5 = Friday (no Saturday).
export const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי"];

/** Today in Israel, as "YYYY-MM-DD". */
export function todayYMD(): string {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
}

/** A database DATE as "YYYY-MM-DD". */
export function toYMD(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" as a database DATE. */
export function fromYMD(ymd: string): Date {
  return new Date(`${ymd}T00:00:00Z`);
}

/** "YYYY-MM-DD" as "DD/MM/YYYY". */
export function formatDMY(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}/${m}/${y}`;
}

/** "DD/MM/YYYY" as "YYYY-MM-DD", or null when it is not a real date. */
export function parseDMY(dmy: string): string | null {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dmy.trim());
  if (!match) return null;
  const [d, m, y] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return toYMD(date);
}

/** True for a real "YYYY-MM-DD". */
export function isYMD(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && parseDMY(formatDMY(value)) === value;
}

/** "YYYY-MM" as "מרץ 2027". */
export function formatMonth(month: string): string {
  const [year, mon] = month.split("-");
  return `${MONTHS[Number(mon) - 1]} ${year}`;
}

/** The days of the month ("YYYY-MM") that fall on the given weekdays, as "YYYY-MM-DD". */
export function daysInMonthOn(month: string, weekdays: number[]): string[] {
  const [year, mon] = month.split("-").map(Number);
  const count = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const result: string[] = [];
  for (let d = 1; d <= count; d++) {
    const date = new Date(Date.UTC(year, mon - 1, d));
    if (weekdays.includes(date.getUTCDay())) result.push(toYMD(date));
  }
  return result;
}
