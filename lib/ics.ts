import type { EventItem } from "./data";

export const MONTH_RANK: Record<string, number> = {
  Jan: 1, Fév: 2, "Févr": 2, Mar: 3, Mars: 3, Avr: 4, Avril: 4, Mai: 5,
  Juin: 6, Juil: 7, Juillet: 7, Août: 8, Aout: 8, Sept: 9, Septembre: 9,
  Oct: 10, Octobre: 10, Nov: 11, Novembre: 11, Déc: 12, Dec: 12, Décembre: 12,
};

// Date réelle d'un événement (jour/mois -> Date, année courante ou suivante)
export function eventDate(e: EventItem): Date {
  const now = new Date();
  const mn = MONTH_RANK[e.month] ?? now.getMonth() + 1;
  const year = mn < now.getMonth() + 1 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(year, mn - 1, Number(e.day));
}

// Convertit un événement en fichier .ics
export function eventICS(e: EventItem): string {
  const d = eventDate(e);
  const year = d.getFullYear();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const now = new Date();
  const tm = e.time.match(/(\d+)h(?:\s*-\s*(\d+)h)?/);
  const startH = tm ? Number(tm[1]) : 9;
  const endH = tm && tm[2] ? Number(tm[2]) : startH + 2;
  const dt = (h: number) => `${year}${month}${day}T${String(h).padStart(2, "0")}0000`;
  const stamp = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tadaa//Quartier//FR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.id}@tadaa`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Africa/Douala:${dt(startH)}`,
    `DTEND;TZID=Africa/Douala:${dt(endH)}`,
    `SUMMARY:${e.title}`,
    `LOCATION:${e.where}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

// Télécharge le .ics (côté client uniquement)
export function downloadICSFile(e: EventItem) {
  const blob = new Blob([eventICS(e)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tadaa-${e.id}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
