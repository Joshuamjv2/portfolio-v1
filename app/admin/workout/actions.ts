"use server";

import { requireAdmin } from "@/lib/auth";
import { daysBetween, mondayOf, moveToWeek, restartWeek, toISO } from "@/lib/workout/logic";
import { parsePlan, type Plan, type Progress } from "@/lib/workout/schema";
import { getPlan, getProgress, savePlan, saveProgress } from "@/lib/workout/store";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** The browser sends its own local date (time zones differ from the server's); accept it only within a day or two. */
function checkToday(today: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw new Error("Bad date");
  if (Math.abs(daysBetween(toISO(new Date()), today)) > 2) throw new Error("Your device date looks wrong");
  return today;
}

async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  await requireAdmin();
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Something went wrong" };
  }
}

export async function saveWorkoutPlan(input: unknown): Promise<Result<Plan>> {
  return run(async () => {
    const plan = parsePlan(input);
    await savePlan(plan);
    return plan;
  });
}

export async function logSession(input: { today: string; week: number; session: "A" | "B"; oneOff: boolean }): Promise<Result<Progress>> {
  return run(async () => {
    const today = checkToday(input.today);
    if (!["A", "B"].includes(input.session) || !Number.isInteger(input.week)) throw new Error("Bad session");
    const [plan, progress] = await Promise.all([getPlan(), getProgress()]);
    // First ever log pins the anchor to the plan's start week.
    const base: Progress = progress ?? { anchorWeek: 1, anchorDate: mondayOf(plan.startDate), log: [] };
    const next: Progress = {
      ...base,
      log: [...base.log, { date: today, week: input.week, session: input.session, oneOff: Boolean(input.oneOff) }].slice(-1000),
    };
    await saveProgress(next);
    return next;
  });
}

export async function restartCurrentWeek(input: { today: string }): Promise<Result<Progress>> {
  return run(async () => {
    const today = checkToday(input.today);
    const [plan, progress] = await Promise.all([getPlan(), getProgress()]);
    const next = restartWeek(plan, progress, today);
    await saveProgress(next);
    return next;
  });
}

export async function moveWeek(input: { today: string; week: number }): Promise<Result<Progress>> {
  return run(async () => {
    const today = checkToday(input.today);
    if (!Number.isInteger(input.week)) throw new Error("Bad week");
    const [plan, progress] = await Promise.all([getPlan(), getProgress()]);
    const next = moveToWeek(plan, progress, today, input.week);
    await saveProgress(next);
    return next;
  });
}
