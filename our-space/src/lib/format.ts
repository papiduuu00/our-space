import {
  format,
  isToday,
  isTomorrow,
  isYesterday,
  isThisYear,
  formatDistanceToNowStrict,
} from "date-fns";

export function fmtDate(d: string | Date, withYear = false) {
  const date = typeof d === "string" ? new Date(d) : d;
  return format(date, withYear || !isThisYear(date) ? "d MMM yyyy" : "d MMM");
}

export function fmtTime(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return format(date, "HH:mm");
}

/** Friendly relative day label: Today / Tomorrow / Mon 5 Aug */
export function fmtDayLabel(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  if (isToday(date)) return "Today";
  if (isTomorrow(date)) return "Tomorrow";
  if (isYesterday(date)) return "Yesterday";
  return format(date, isThisYear(date) ? "EEE d MMM" : "EEE d MMM yyyy");
}

export function fmtRelative(d: string | Date) {
  const date = typeof d === "string" ? new Date(d) : d;
  return formatDistanceToNowStrict(date, { addSuffix: true });
}

export function fmtMoney(amount: number, currency = "Ft") {
  const rounded = Math.round(amount);
  const grouped = rounded.toLocaleString("en-US").replace(/,/g, " ");
  return `${grouped} ${currency}`;
}

/** For <input type="datetime-local"> value binding */
export function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}
