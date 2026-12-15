// Rechnen mit Trainingstagen und Uhrzeiten. Ein Tag ist immer "JJJJ-MM-TT" und wird in UTC
// gerechnet, damit Zeitzone und Sommerzeit ihn nicht verschieben.

const DAY_MS = 24 * 60 * 60 * 1000;

export const toDay = (date: Date) => date.toISOString().slice(0, 10);

/** Heute in Dresden, auch wenn der Server in UTC läuft (sv-SE schreibt JJJJ-MM-TT) */
export const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(new Date());

export const addDays = (day: string, days: number) => toDay(new Date(Date.parse(day) + days * DAY_MS));

/** Tag aus der Adresse, null bei Unsinn wie 2026-02-30 */
export function parseDay(value: unknown): string | null {
  if (typeof value !== "string" || !/^20\d\d-\d\d-\d\d$/.test(value)) return null;
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && toDay(date) === value ? value : null;
}

/** Montag bis Sonntag der Woche, in der `day` liegt */
export function weekDays(day: string): string[] {
  const monday = addDays(day, -((new Date(day).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
}

/** Erster Tag des Monats, um `months` Monate verschoben */
export function startOfMonth(day: string, months = 0): string {
  const date = new Date(day);
  return toDay(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1)));
}

/** Alle Tage des Monats, aufgefüllt zu ganzen Wochen */
export function monthDays(day: string): string[] {
  const end = weekDays(addDays(startOfMonth(day, 1), -1))[6];
  const days = weekDays(startOfMonth(day));
  while (days[days.length - 1] < end) days.push(addDays(days[days.length - 1], 1));
  return days;
}

/** Kalenderwoche nach ISO: Es zählt das Jahr, in dem der Donnerstag liegt */
export function calendarWeek(day: string): number {
  const thursday = weekDays(day)[3];
  return Math.floor((Date.parse(thursday) - Date.parse(`${thursday.slice(0, 4)}-01-01`)) / DAY_MS / 7) + 1;
}

export const formatDay = (day: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) =>
  new Date(day).toLocaleDateString("de-DE", { ...options, timeZone: "UTC" });

/** "18:00" plus 90 Minuten ist "19:30", nach Mitternacht geht es bei "00:00" weiter */
export function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number);
  const total = hours * 60 + mins + minutes;
  return [Math.floor(total / 60) % 24, total % 60].map((part) => String(part).padStart(2, "0")).join(":");
}

/** Gibt jeder Übung Anfang und Ende, die nächste beginnt, wo die vorige aufhört */
export function withTimes<T extends { duration: number }>(items: T[], startTime: string) {
  let elapsed = 0;
  return items.map((item) => ({
    ...item,
    from: addMinutes(startTime, elapsed),
    to: addMinutes(startTime, (elapsed += item.duration)),
  }));
}

/** Pläne mit Datum ab `day`, der nächste zuerst. Der ganze Tag zählt, auch wenn das Training schon lief. */
export function upcomingPlans<T extends { date: string | null; startTime: string }>(plans: T[], day: string) {
  return plans
    .flatMap((plan) => (plan.date && plan.date >= day ? [{ ...plan, date: plan.date }] : []))
    .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
}

export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = `${minutes % 60} Min`;
  if (!hours) return rest;
  return minutes % 60 ? `${hours} Std ${rest}` : `${hours} Std`;
}

interface PlanItemText {
  customTitle: string | null;
  customSetup: string | null;
  customCues: string | null;
  drill: { title: string; objective: string; execution: string[]; keyPoints: string[] } | null;
}

/** Texte einer Übung: Eigene Angaben (auch leere) gehen vor, null heißt: wie im Drill */
export function planItemText({ customTitle, customSetup, customCues, drill }: PlanItemText) {
  return {
    title: drill?.title ?? customTitle ?? "",
    setup: customSetup ?? drill?.execution.join("\n") ?? "",
    cues: customCues ?? (drill?.keyPoints.join("\n") || drill?.objective) ?? "",
  };
}
