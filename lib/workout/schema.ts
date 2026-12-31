import { z } from "zod";

const text = (max = 300) => z.string().trim().max(max);
const key = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes");
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const exerciseSchema = z.object({
  key,
  name: text(80).min(1),
  gear: z.array(text(40)).max(6), // equipment this needs; empty = floor / bodyweight
  cues: z.array(text(200)).min(1).max(6),
  easier: text(200),
  figure: text(40).default(""), // key into FIGURES, or "" for no drawing
  backRisk: z.boolean().default(false), // held back while "back aches" is on
  swap: text(60).default(""), // back-safe replacement exercise key
});

export const itemSchema = z.object({
  exercise: key,
  sets: z.number().int().min(1).max(10),
  reps: text(30).min(1),
  note: text(200).default(""), // what's different this phase
  name: text(80).default(""), // optional display name for this phase
});

export const phaseSchema = z.object({
  name: text(40).min(1),
  from: z.number().int().min(1).max(104),
  to: z.number().int().min(1).max(104),
  focus: text(300),
  walk: text(120),
  A: z.array(itemSchema).min(1).max(10),
  B: z.array(itemSchema).min(1).max(10),
});

export const planSchema = z
  .object({
    startDate: isoDate,
    weightKg: z.number().min(25).max(250).nullable(),
    backSafe: z.boolean(),
    restSeconds: z.number().int().min(15).max(300),
    easyStart: z.object({ weeks: z.number().int().min(0).max(8), maxSets: z.number().int().min(1).max(5) }),
    equipment: z.array(text(40).min(1)).max(40),
    notes: text(2000), // about you, for the AI prompt
    exercises: z.array(exerciseSchema).min(1).max(120),
    phases: z.array(phaseSchema).min(1).max(12),
  })
  .superRefine((plan, ctx) => {
    const keys = new Set<string>();
    plan.exercises.forEach((e, i) => {
      if (keys.has(e.key)) ctx.addIssue({ code: "custom", path: ["exercises", i, "key"], message: `Two exercises share the key "${e.key}"` });
      keys.add(e.key);
    });
    plan.exercises.forEach((e, i) => {
      if (e.swap && !keys.has(e.swap)) ctx.addIssue({ code: "custom", path: ["exercises", i, "swap"], message: `Swap "${e.swap}" isn't an exercise in the plan` });
    });
    let expect = 1;
    plan.phases.forEach((p, i) => {
      if (p.from !== expect || p.to < p.from)
        ctx.addIssue({ code: "custom", path: ["phases", i], message: `Phase "${p.name}" should start at week ${expect} and end on or after it` });
      expect = p.to + 1;
      for (const s of ["A", "B"] as const)
        p[s].forEach((it, j) => {
          if (!keys.has(it.exercise))
            ctx.addIssue({ code: "custom", path: ["phases", i, s, j], message: `"${it.exercise}" isn't an exercise in the plan` });
        });
    });
  });

export const logEntrySchema = z.object({
  date: isoDate,
  week: z.number().int().min(1).max(104),
  session: z.enum(["A", "B"]),
  oneOff: z.boolean(),
});

export const progressSchema = z.object({
  anchorWeek: z.number().int().min(1).max(104),
  anchorDate: isoDate, // a Monday: the plan was on anchorWeek during this week
  log: z.array(logEntrySchema).max(1000),
});

export type Exercise = z.infer<typeof exerciseSchema>;
export type PlanItem = z.infer<typeof itemSchema>;
export type Phase = z.infer<typeof phaseSchema>;
export type Plan = z.infer<typeof planSchema>;
export type Progress = z.infer<typeof progressSchema>;
export type LogEntry = z.infer<typeof logEntrySchema>;

export function parsePlan(input: unknown): Plan {
  const r = planSchema.safeParse(input);
  if (!r.success)
    throw new Error(
      r.error.issues
        .slice(0, 6)
        .map((i) => `${i.path.join(" › ") || "plan"}: ${i.message}`)
        .join("\n"),
    );
  return r.data;
}
