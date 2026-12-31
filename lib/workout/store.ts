import "server-only";
import { readPrivateJson, writePrivateJson } from "@/lib/r2";
import { defaultPlan } from "./default";
import { parsePlan, progressSchema, type Plan, type Progress } from "./schema";

const PLAN_KEY = "workout/plan.json";
const PROGRESS_KEY = "workout/progress.json";

/** Workout data lives only in the private data bucket and is never cached or rendered publicly. */
export async function getPlan(): Promise<Plan> {
  const raw = await readPrivateJson(PLAN_KEY);
  if (!raw) return defaultPlan;
  try {
    return parsePlan(raw);
  } catch (err) {
    console.error("[workout] saved plan is invalid, using the default:", err);
    return defaultPlan;
  }
}

export async function getProgress(): Promise<Progress | null> {
  const raw = await readPrivateJson(PROGRESS_KEY);
  const parsed = progressSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

export const savePlan = (plan: Plan) => writePrivateJson(PLAN_KEY, plan);
export const saveProgress = (progress: Progress) => writePrivateJson(PROGRESS_KEY, progress, { backup: false });
