/** Pure helpers shared by the server and the workout screens. Dates are local calendar days as YYYY-MM-DD. */
import type { Exercise, LogEntry, Phase, Plan, Progress } from "./schema";

export type Session = "A" | "B";
export type DayKind = Session | "walk" | "long" | "rest";

const pad = (n: number) => String(n).padStart(2, "0");
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86_400_000);
export const addDays = (iso: string, n: number) => {
  const d = new Date(utc(iso) + n * 86_400_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
/** Monday = 0 … Sunday = 6 */
export const weekdayIndex = (iso: string) => (new Date(utc(iso)).getUTCDay() + 6) % 7;
export const mondayOf = (iso: string) => addDays(iso, -weekdayIndex(iso));
export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const totalWeeks = (plan: Plan) => plan.phases[plan.phases.length - 1].to;
export const phaseFor = (plan: Plan, week: number): Phase =>
  plan.phases.find((p) => week >= p.from && week <= p.to) ?? plan.phases[plan.phases.length - 1];
export const phaseIndex = (plan: Plan, week: number) => Math.max(0, plan.phases.indexOf(phaseFor(plan, week)));

/** Odd weeks: A · B · A. Even weeks: B · A · B. */
export function schedule(week: number): DayKind[] {
  return week % 2 ? ["A", "walk", "B", "walk", "A", "long", "rest"] : ["B", "walk", "A", "walk", "B", "long", "rest"];
}

export function anchor(plan: Plan, progress: Progress | null) {
  return progress ? { week: progress.anchorWeek, date: progress.anchorDate } : { week: 1, date: mondayOf(plan.startDate) };
}

/** Where the plan is today. `raw` can be < 1 (not started) or > total (finished). */
export function position(plan: Plan, progress: Progress | null, today: string) {
  const a = anchor(plan, progress);
  const raw = a.week + Math.floor(daysBetween(a.date, mondayOf(today)) / 7);
  const total = totalWeeks(plan);
  return { raw, week: Math.min(Math.max(raw, 1), total), total, notStarted: raw < 1, finished: raw > total, day: weekdayIndex(today) };
}

export type SessionItem = {
  key: string;
  name: string;
  gear: string[];
  missingGear: string[];
  cues: string[];
  easier: string;
  figure: string;
  sets: number;
  reps: string;
  note: string;
};

const has = (equipment: string[], g: string) => equipment.some((e) => e.trim().toLowerCase() === g.trim().toLowerCase());

/** The exercises for one session, with back-safe swaps and easy-start set caps applied. */
export function buildSession(plan: Plan, week: number, session: Session): SessionItem[] {
  const byKey = new Map(plan.exercises.map((e) => [e.key, e]));
  const phase = phaseFor(plan, week);
  return phase[session].map((item) => {
    let ex = byKey.get(item.exercise) as Exercise;
    let note = item.note;
    let name = item.name || ex.name;
    if (plan.backSafe && ex.backRisk && ex.swap && byKey.has(ex.swap)) {
      const original = ex;
      ex = byKey.get(ex.swap) as Exercise;
      name = ex.name;
      note = `Back-safe swap for ${original.name.toLowerCase()} while your back aches.`;
    }
    const sets = week <= plan.easyStart.weeks ? Math.min(item.sets, plan.easyStart.maxSets) : item.sets;
    return {
      key: ex.key,
      name,
      gear: ex.gear,
      missingGear: ex.gear.filter((g) => !has(plan.equipment, g)),
      cues: ex.cues,
      easier: ex.easier,
      figure: ex.figure,
      sets,
      reps: item.reps,
      note,
    };
  });
}

/** Day indexes (0 = Monday) ticked off in the given plan week. One-off sessions don't count. */
export function doneDays(log: LogEntry[], week: number, monday: string) {
  const days = new Set<number>();
  for (const e of log) {
    if (e.oneOff || e.week !== week) continue;
    const d = daysBetween(monday, e.date);
    if (d >= 0 && d < 7) days.add(d);
  }
  return days;
}

/** Restart the current week: back to its first session, this week's ticks cleared. */
export function restartWeek(plan: Plan, progress: Progress | null, today: string): Progress {
  const { week } = position(plan, progress, today);
  const monday = mondayOf(today);
  const log = (progress?.log ?? []).filter((e) => e.oneOff || daysBetween(monday, e.date) < 0 || daysBetween(monday, e.date) > 6);
  return { anchorWeek: week, anchorDate: monday, log };
}

/** Move the plan to another week, starting from this week. */
export function moveToWeek(plan: Plan, progress: Progress | null, today: string, week: number): Progress {
  const monday = mondayOf(today);
  const w = Math.min(Math.max(week, 1), totalWeeks(plan));
  const log = (progress?.log ?? []).filter((e) => e.oneOff || daysBetween(monday, e.date) < 0 || daysBetween(monday, e.date) > 6);
  return { anchorWeek: w, anchorDate: monday, log };
}

export const proteinTarget = (weightKg: number | null) => (weightKg ? Math.round(weightKg * 1.6) : null);
