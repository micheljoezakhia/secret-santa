import type { RoomDates } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

/** ISO -> value for <input type="datetime-local"> in the viewer's timezone. */
export function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value (local time) -> ISO, or null when empty. */
export function fromLocalInput(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function formatMoment(iso: string, withTime = true): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(iso));
}

export type Milestone = { key: "draw" | "exchange" | "ends"; label: string; at: string };

export function milestones(dates: RoomDates, drawnAt?: string | null): Milestone[] {
  const list: Milestone[] = [];
  const drawAt = drawnAt ?? dates.drawAt;
  if (drawAt) list.push({ key: "draw", label: drawnAt ? "Draw sealed" : "Automatic draw", at: drawAt });
  if (dates.exchangeAt) list.push({ key: "exchange", label: "Gift swap", at: dates.exchangeAt });
  if (dates.endsAt) list.push({ key: "ends", label: "The big reveal", at: dates.endsAt });
  return list.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

/** Validates the three dates the way the server does, with friendly messages. */
export function datesProblem(d: RoomDates): string | null {
  if (d.exchangeAt && d.endsAt && Date.parse(d.endsAt) < Date.parse(d.exchangeAt)) return "Secret Santa should end on or after the gift swap.";
  if (d.drawAt && d.exchangeAt && Date.parse(d.drawAt) >= Date.parse(d.exchangeAt)) return "The automatic draw has to happen before the gift swap.";
  return null;
}
