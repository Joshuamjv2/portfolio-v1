"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { saveWorkoutPlan } from "@/app/admin/workout/actions";
import { inputCls, LinesField, ListEditor, SelectField, slugify, TextArea, TextField, Toggle } from "@/components/admin/fields";
import { FIGURE_KEYS } from "@/lib/workout/figures";
import { proteinTarget } from "@/lib/workout/logic";
import { planSchema, type Exercise, type Plan, type PlanItem } from "@/lib/workout/schema";
import { ExerciseFigure } from "./ExerciseFigure";

const TABS = ["About you", "Equipment", "Exercises", "Phases", "Regenerate with AI"] as const;
type Tab = (typeof TABS)[number];

const hasGear = (plan: Plan, g: string) => plan.equipment.some((e) => e.toLowerCase() === g.toLowerCase());

export function WorkoutEditor({ initial, r2Ready }: { initial: Plan; r2Ready: boolean }) {
  const [plan, setPlan] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<Tab>("About you");
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(plan) !== saved, [plan, saved]);
  const set = (patch: Partial<Plan>) => setPlan((p) => ({ ...p, ...patch }));

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () =>
    start(async () => {
      const res = await saveWorkoutPlan(plan);
      if (res.ok) {
        setPlan(res.data);
        setSaved(JSON.stringify(res.data));
        setStatus({ tone: "ok", text: "Saved. Your workout screens use the new plan now." });
      } else setStatus({ tone: "error", text: res.error });
    });

  const keys = plan.exercises.map((e) => e.key);
  const protein = proteinTarget(plan.weightKg);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-3">
          <nav className="flex items-center gap-4 text-sm" aria-label="Workout">
            <Link href="/admin" className="font-display text-lg font-semibold">Admin</Link>
            <Link href="/admin/workout" className="text-muted hover:text-fg">Today</Link>
            <Link href="/admin/workout/plan" className="text-muted hover:text-fg">Plan</Link>
            <span className="font-semibold">Edit</span>
          </nav>
          <div className="flex items-center gap-3">
            {status && (
              <p role="status" className={`max-w-[420px] text-sm whitespace-pre-line ${status.tone === "error" ? "text-accent-2" : status.tone === "ok" ? "text-live" : "text-muted"}`}>
                {status.text}
              </p>
            )}
            {dirty && <span className="font-mono text-xs text-accent-2">unsaved changes</span>}
            <button type="button" onClick={save} disabled={!dirty || pending || !r2Ready} className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-40">
              {pending ? "Saving…" : "Save plan"}
            </button>
          </div>
        </div>
      </header>

      {!r2Ready && (
        <p className="mx-auto mt-4 max-w-[1400px] rounded-xl border border-warn-line bg-raised px-4 py-3 text-sm text-accent-2">
          Cloudflare R2 isn&apos;t configured, so you can explore but not save. Add the R2 environment variables from the README and redeploy.
        </p>
      )}

      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-8 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="md:sticky md:top-24 md:self-start">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {TABS.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => setTab(t)}
                  aria-current={tab === t}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap ${tab === t ? "bg-raised font-semibold" : "text-muted hover:text-fg"}`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section className="flex min-w-0 flex-col gap-5">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight">{tab}</h1>
            <p className="mt-1 text-muted-2">Only you can see this. It never appears on the public site, in search or in the sitemap.</p>
          </div>

          {tab === "About you" && (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField label="Plan start date" type="date" value={plan.startDate} onChange={(v) => set({ startDate: v })} help="Week 1 begins the Monday of this week." />
                <TextField
                  label="Weight (kg)"
                  type="number"
                  value={plan.weightKg?.toString() ?? ""}
                  onChange={(v) => set({ weightKg: v === "" ? null : Math.max(0, Number(v)) || null })}
                />
                <div className="flex flex-col gap-1.5">
                  <p className="text-sm font-medium text-muted">Daily protein target</p>
                  <p className="py-1.5 font-display text-2xl font-semibold">{protein ? `${protein} g` : "Add weight"}</p>
                  <p className="text-xs text-faint">About 1.6 g per kg of body weight</p>
                </div>
              </div>
              <Toggle
                label="Back aches sometimes"
                help="While on, exercises marked as hard on the back are swapped for their back-safe version."
                checked={plan.backSafe}
                onChange={(v) => set({ backSafe: v })}
              />
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField label="Rest between sets (seconds)" type="number" value={String(plan.restSeconds)} onChange={(v) => set({ restSeconds: Math.min(300, Math.max(15, Number(v) || 75)) })} />
                <TextField
                  label="Easy-start weeks"
                  type="number"
                  value={String(plan.easyStart.weeks)}
                  onChange={(v) => set({ easyStart: { ...plan.easyStart, weeks: Math.min(8, Math.max(0, Number(v) || 0)) } })}
                />
                <TextField
                  label="Max sets in easy-start weeks"
                  type="number"
                  value={String(plan.easyStart.maxSets)}
                  onChange={(v) => set({ easyStart: { ...plan.easyStart, maxSets: Math.min(5, Math.max(1, Number(v) || 2)) } })}
                />
              </div>
              <TextArea
                label="About you, for the AI prompt"
                rows={6}
                value={plan.notes}
                onChange={(v) => set({ notes: v })}
                help="Goals, fitness level, health notes and schedule. It goes into the prompt you copy in Regenerate with AI."
              />
            </>
          )}

          {tab === "Equipment" && <EquipmentEditor plan={plan} set={set} />}

          {tab === "Exercises" && (
            <ListEditor<Exercise>
              items={plan.exercises}
              onChange={(v) => set({ exercises: v })}
              max={120}
              title={(e) => `${e.name}${e.backRisk ? " · hard on the back" : ""}${e.gear.some((g) => !hasGear(plan, g)) ? " · missing equipment" : ""}`}
              make={() => ({ key: `exercise-${Math.random().toString(36).slice(2, 6)}`, name: "New exercise", gear: [], cues: ["Describe the start position."], easier: "", figure: "", backRisk: false, swap: "" })}
              addLabel="Add exercise"
              render={(e, u) => (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Name" value={e.name} onChange={(v) => u({ name: v })} />
                    <TextField label="Key" value={e.key} onChange={(v) => u({ key: slugify(v) })} help="Used by the plan to refer to this exercise. Changing it breaks phases that use the old key." />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <p className="text-sm font-medium text-muted">Equipment it needs</p>
                    <div className="flex flex-wrap gap-2">
                      {plan.equipment.map((g) => {
                        const on = e.gear.some((x) => x.toLowerCase() === g.toLowerCase());
                        return (
                          <button
                            key={g}
                            type="button"
                            aria-pressed={on}
                            onClick={() => u({ gear: on ? e.gear.filter((x) => x.toLowerCase() !== g.toLowerCase()) : [...e.gear, g] })}
                            className={`min-h-9 rounded-full border px-3 text-sm ${on ? "border-live bg-live/10" : "border-line-3 text-muted"}`}
                          >
                            {on ? "✓ " : "+ "}
                            {g}
                          </button>
                        );
                      })}
                      {e.gear
                        .filter((g) => !hasGear(plan, g))
                        .map((g) => (
                          <span key={g} className="flex min-h-9 items-center rounded-full border border-dashed border-warn-line px-3 text-sm text-accent-2">
                            {g} (not in your equipment)
                          </span>
                        ))}
                    </div>
                    <p className="text-xs text-faint">None selected means floor / bodyweight only.</p>
                  </div>
                  <LinesField label="How-to cues" rows={4} value={e.cues} onChange={(v) => u({ cues: v.length ? v : [""] })} />
                  <TextField label="Easier option" value={e.easier} onChange={(v) => u({ easier: v })} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-3">
                      <SelectField label="Guide drawing" value={e.figure || "(none)"} options={["(none)", ...FIGURE_KEYS]} onChange={(v) => u({ figure: v === "(none)" ? "" : v })} />
                      <Toggle label="Hard on the back" help="Swapped while “Back aches sometimes” is on" checked={e.backRisk} onChange={(v) => u({ backRisk: v })} />
                      {e.backRisk && (
                        <SelectField label="Back-safe swap" value={e.swap || "(none)"} options={["(none)", ...keys.filter((k) => k !== e.key)]} onChange={(v) => u({ swap: v === "(none)" ? "" : v })} />
                      )}
                    </div>
                    {e.figure ? <ExerciseFigure figure={e.figure} name={e.name} /> : <p className="rounded-xl border border-dashed border-line-3 p-6 text-center text-sm text-faint">No drawing picked</p>}
                  </div>
                </>
              )}
            />
          )}

          {tab === "Phases" && <PhasesEditor plan={plan} set={set} />}

          {tab === "Regenerate with AI" && <AiPanel plan={plan} onImport={(p) => { setPlan(p); setStatus({ tone: "info", text: "Imported. Check the Phases and Exercises tabs, then press Save plan." }); }} />}
        </section>
      </div>
    </div>
  );
}

function EquipmentEditor({ plan, set }: { plan: Plan; set: (p: Partial<Plan>) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const name = draft.trim();
    if (!name || hasGear(plan, name)) return;
    set({ equipment: [...plan.equipment, name] });
    setDraft("");
  };
  const used = (g: string) => plan.exercises.filter((e) => e.gear.some((x) => x.toLowerCase() === g.toLowerCase())).length;
  return (
    <>
      <p className="text-sm text-muted-2">Remove something and any exercise that needs it is flagged. Add new equipment, then regenerate the plan with AI to start using it.</p>
      <ul className="flex flex-col gap-2">
        {plan.equipment.map((g) => (
          <li key={g} className="flex items-center justify-between gap-3 rounded-xl border border-line-2 bg-panel px-4 py-3">
            <span>
              <span className="font-medium">{g}</span>
              <span className="ml-2 font-mono text-xs text-faint">used by {used(g)} exercise{used(g) === 1 ? "" : "s"}</span>
            </span>
            <button type="button" onClick={() => set({ equipment: plan.equipment.filter((x) => x !== g) })} className="rounded-md px-3 py-1.5 text-sm text-faint hover:text-accent-2">
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <input
          aria-label="New equipment"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
          placeholder="e.g. Pull-up bar, dumbbells, kettlebell…"
          className={inputCls}
        />
        <button type="button" onClick={add} className="rounded-lg border border-line-3 px-4 text-sm">
          Add
        </button>
      </div>
    </>
  );
}

function PhasesEditor({ plan, set }: { plan: Plan; set: (p: Partial<Plan>) => void }) {
  const [i, setI] = useState(0);
  const idx = Math.min(i, plan.phases.length - 1);
  const phase = plan.phases[idx];
  const keys = plan.exercises.map((e) => e.key);
  const name = (k: string) => plan.exercises.find((e) => e.key === k)?.name ?? k;
  const update = (patch: Partial<typeof phase>) => set({ phases: plan.phases.map((p, j) => (j === idx ? { ...p, ...patch } : p)) });
  const itemEditor = (s: "A" | "B") => (
    <ListEditor<PlanItem>
      items={phase[s]}
      onChange={(v) => update({ [s]: v })}
      max={10}
      title={(it) => `${it.name || name(it.exercise)} · ${it.sets} × ${it.reps}`}
      make={() => ({ exercise: keys[0], sets: 3, reps: "10", note: "", name: "" })}
      addLabel={`Add to Workout ${s}`}
      render={(it, u) => (
        <>
          <div className="grid gap-4 sm:grid-cols-[1fr_100px_140px]">
            <SelectField label="Exercise" value={it.exercise} options={keys} onChange={(v) => u({ exercise: v })} />
            <TextField label="Sets" type="number" value={String(it.sets)} onChange={(v) => u({ sets: Math.min(10, Math.max(1, Number(v) || 1)) })} />
            <TextField label="Reps / time" value={it.reps} onChange={(v) => u({ reps: v })} />
          </div>
          <TextField label="Name for this phase (optional)" value={it.name} placeholder={name(it.exercise)} onChange={(v) => u({ name: v })} />
          <TextField label="Note for this phase (optional)" value={it.note} placeholder="e.g. 3 s on the way down" onChange={(v) => u({ note: v })} />
        </>
      )}
    />
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Phase" className="flex flex-wrap gap-1 rounded-lg border border-line bg-ink p-[3px] text-sm">
          {plan.phases.map((p, j) => (
            <button key={j} type="button" role="tab" aria-selected={j === idx} onClick={() => setI(j)} className={`rounded-md px-3 py-1.5 ${j === idx ? "bg-fg text-ink" : "text-muted"}`}>
              W{p.from}–{p.to} {p.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            const last = plan.phases[plan.phases.length - 1];
            set({ phases: [...plan.phases, { ...structuredClone(last), name: "New phase", from: last.to + 1, to: last.to + 4 }] });
            setI(plan.phases.length);
          }}
          className="rounded-lg border border-dashed border-line-3 px-3 py-1.5 text-sm text-muted"
        >
          + Add phase
        </button>
        {plan.phases.length > 1 && idx === plan.phases.length - 1 && (
          <button type="button" onClick={() => { set({ phases: plan.phases.slice(0, -1) }); setI(idx - 1); }} className="rounded-lg px-3 py-1.5 text-sm text-faint hover:text-accent-2">
            Remove last phase
          </button>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_100px_100px]">
        <TextField label="Phase name" value={phase.name} onChange={(v) => update({ name: v })} />
        <TextField label="From week" type="number" value={String(phase.from)} onChange={(v) => update({ from: Number(v) || 1 })} />
        <TextField label="To week" type="number" value={String(phase.to)} onChange={(v) => update({ to: Number(v) || phase.from })} />
      </div>
      <TextArea label="Focus" rows={2} value={phase.focus} onChange={(v) => update({ focus: v })} />
      <TextField label="Walks" value={phase.walk} onChange={(v) => update({ walk: v })} />
      <h2 className="mt-2 font-display text-lg font-semibold">Workout A</h2>
      {itemEditor("A")}
      <h2 className="mt-2 font-display text-lg font-semibold">Workout B</h2>
      {itemEditor("B")}
    </>
  );
}

function buildPrompt(plan: Plan) {
  const current = { restSeconds: plan.restSeconds, easyStart: plan.easyStart, exercises: plan.exercises, phases: plan.phases };
  return `You are a careful strength and conditioning coach. Write me a new progressive home workout plan.

ABOUT ME
${plan.notes || "(no notes)"}
Back aches sometimes: ${plan.backSafe ? "yes" : "no"}.

EQUIPMENT I HAVE (use nothing else; bodyweight/floor moves are fine)
${plan.equipment.map((e) => `- ${e}`).join("\n")}

RULES
- 3 workouts a week (A and B alternate) plus walks. Each workout: 4–6 exercises, about 30 minutes.
- Phases are consecutive blocks of weeks starting at week 1 (e.g. 1–4, 5–8, 9–12). Make each phase a little harder.
- Mark exercises that load the lower back (hip hinges, ab wheel, etc.) with "backRisk": true and give a back-safe "swap" (the key of another exercise in the list).
- "gear" must only contain names from my equipment list, spelled exactly the same.
- "figure" may be one of these existing drawings when the move matches: ${FIGURE_KEYS.join(", ")}. Otherwise use "".
- 2–4 short, plain cues per exercise, plus an "easier" option.
- Reply with ONLY a JSON object, no explanation, in exactly this shape:

{
  "restSeconds": number,
  "easyStart": { "weeks": number, "maxSets": number },
  "exercises": [{ "key": "kebab-case-id", "name": string, "gear": [string], "cues": [string], "easier": string, "figure": string, "backRisk": boolean, "swap": string }],
  "phases": [{ "name": string, "from": number, "to": number, "focus": string, "walk": string,
    "A": [{ "exercise": "exercise key", "sets": number, "reps": string, "note": string, "name": string }],
    "B": [ same as A ] }]
}

MY CURRENT PLAN (improve on it, keep what works)
${JSON.stringify(current, null, 2)}`;
}

function AiPanel({ plan, onImport }: { plan: Plan; onImport: (p: Plan) => void }) {
  const [copied, setCopied] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const prompt = useMemo(() => buildPrompt(plan), [plan]);

  const check = () => {
    try {
      const cleaned = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      const data = JSON.parse(cleaned.slice(start, end + 1));
      const merged = {
        ...plan,
        restSeconds: data.restSeconds ?? plan.restSeconds,
        easyStart: data.easyStart ?? plan.easyStart,
        exercises: (data.exercises ?? []).map((e: Partial<Exercise>) => ({ figure: "", backRisk: false, swap: "", easier: "", gear: [], ...e })),
        phases: (data.phases ?? []).map((p: { A?: Partial<PlanItem>[]; B?: Partial<PlanItem>[] }) => ({
          ...p,
          A: (p.A ?? []).map((it) => ({ note: "", name: "", ...it })),
          B: (p.B ?? []).map((it) => ({ note: "", name: "", ...it })),
        })),
      };
      const parsed = planSchema.safeParse(merged);
      if (!parsed.success) {
        setResult({ ok: false, text: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(" › ")}: ${i.message}`).join("\n") });
        return;
      }
      const p = parsed.data;
      const missing = new Set(p.exercises.flatMap((e) => e.gear).filter((g) => !hasGear(p, g)));
      const count = p.phases.reduce((n, ph) => n + ph.A.length + ph.B.length, 0);
      onImport(p);
      setResult({
        ok: true,
        text: `✓ Imported ${p.phases.length} phases (${p.phases[p.phases.length - 1].to} weeks), ${p.exercises.length} exercises, ${count} session slots.${missing.size ? ` Needs equipment you don't have: ${[...missing].join(", ")}.` : " Every exercise uses equipment you have."}`,
      });
    } catch {
      setResult({ ok: false, text: "That doesn't look like JSON. Copy only the AI's JSON answer and paste it here." });
    }
  };

  return (
    <>
      <p className="text-muted-2">
        Copy the prompt into any AI chat. It includes your notes, equipment and the current plan. Paste the answer back here, check it, then press Save plan. Your start date, weight and progress stay as they are.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(prompt).then(() => setCopied(true)).catch(() => setCopied(false))}
          className="rounded-lg bg-fg px-4 py-2.5 text-sm font-semibold text-ink"
        >
          {copied ? "Copied ✓" : "Copy AI prompt"}
        </button>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([JSON.stringify(plan, null, 2)], { type: "application/json" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "workout-plan.json";
            a.click();
            URL.revokeObjectURL(a.href);
          }}
          className="rounded-lg border border-line-3 px-4 py-2.5 text-sm"
        >
          Download current plan
        </button>
      </div>
      <details className="rounded-xl border border-line-2 bg-panel p-4">
        <summary className="cursor-pointer text-sm font-medium">See the prompt</summary>
        <pre className="mt-3 max-h-80 overflow-auto font-mono text-xs whitespace-pre-wrap text-muted">{prompt}</pre>
      </details>
      <TextArea label="Paste the AI's answer" rows={10} mono value={text} onChange={setText} placeholder='{ "exercises": [ … ], "phases": [ … ] }' />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className={`text-sm whitespace-pre-line ${result?.ok ? "text-live" : "text-accent-2"}`}>{result?.text}</p>
        <button type="button" onClick={check} disabled={!text.trim()} className="rounded-lg border border-line-3 px-4 py-2.5 text-sm disabled:opacity-40">
          Check &amp; import
        </button>
      </div>
    </>
  );
}
