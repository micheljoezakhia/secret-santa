import type { RoomDates } from "./types";

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\r?\n/g, "\\n");

/** A calendar file with the gift swap and the reveal, generated in the browser. */
export function buildIcs(room: { code: string; name: string; dates: RoomDates }, url: string): string | null {
  const events: string[] = [];
  const add = (id: string, startIso: string, minutes: number, summary: string, description: string) => {
    const start = new Date(startIso);
    const end = new Date(start.getTime() + minutes * 60_000);
    events.push(
      [
        "BEGIN:VEVENT",
        `UID:${room.code}-${id}@sealed-santa`,
        `DTSTAMP:${stamp(new Date())}`,
        `DTSTART:${stamp(start)}`,
        `DTEND:${stamp(end)}`,
        `SUMMARY:${esc(summary)}`,
        `DESCRIPTION:${esc(description)}`,
        `URL:${url}`,
        "BEGIN:VALARM",
        "TRIGGER:-P1D",
        "ACTION:DISPLAY",
        `DESCRIPTION:${esc(summary)} tomorrow`,
        "END:VALARM",
        "END:VEVENT",
      ].join("\r\n"),
    );
  };
  if (room.dates.exchangeAt) add("swap", room.dates.exchangeAt, 120, `Secret Santa gift swap: ${room.name}`, `Bring your gift! Room: ${url}`);
  if (room.dates.endsAt) add("reveal", room.dates.endsAt, 30, `Secret Santa reveal: ${room.name}`, `Find out who had who. Room: ${url}`);
  if (!events.length) return null;
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Sealed Santa//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", ...events, "END:VCALENDAR"].join("\r\n");
}

export function downloadIcs(filename: string, ics: string) {
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
