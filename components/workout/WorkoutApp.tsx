"use client";

import Link from "next/link";
import { useEffect, useReducer, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { logSession, moveWeek, restartCurrentWeek } from "@/app/admin/workout/actions";
import {
  buildSession,
  DAY_NAMES,
  DAY_SHORT,
  doneDays,
  mondayOf,
  phaseFor,
  position,
  schedule,
  toISO,
  totalWeeks,
  type Session,
  type SessionItem,
} from "@/lib/workout/logic";
import type { Plan, Progress } from "@/lib/workout/schema";
import { ExerciseFigure } from "./ExerciseFigure";

const PHASE_COLORS = ["var(--live)", "var(--accent)", "var(--sky)", "var(--accent-2)", "var(--muted)"];
const noop = () => () => {};
const useToday = () => useSyncExternalStore(noop, () => toISO(new Date()), () => null);

// ---- session run state ----
type Meta = { week: number; session: Session; oneOff: boolean };
type Run = { screen: "today" | "exercise" | "rest" | "done"; list: SessionItem[]; ex: number; set: number; left: number; rest: number; meta: Meta | null };
type Action =
  | { type: "start"; list: SessionItem[]; meta: Meta; rest: number }
  | { type: "doneSet" }
  | { type: "tick" }
  | { type: "addTime" }
  | { type: "endRest" }
  | { type: "skip" }
  | { type: "reset" };

function advance(s: Run): Run {
  const cur = s.list[s.ex];
  if (s.set < cur.sets) return { ...s, screen: "exercise", set: s.set + 1 };
  if (s.ex + 1 < s.list.length) return { ...s, screen: "exercise", ex: s.ex + 1, set: 1 };
  return { ...s, screen: "done" };
}

function reducer(s: Run, a: Action): Run {
  switch (a.type) {
    case "start":
      return { screen: "exercise", list: a.list, ex: 0, set: 1, left: a.rest, rest: a.rest, meta: a.meta };
    case "doneSet": {
      const last = s.ex === s.list.length - 1 && s.set >= s.list[s.ex].sets;
      return last ? { ...s, screen: "done" } : { ...s, screen: "rest", left: s.rest };
    }
    case "tick":
      if (s.screen !== "rest") return s;
      return s.left <= 1 ? advance(s) : { ...s, left: s.left - 1 };
    case "addTime":
      return { ...s, left: s.left + 15 };
    case "endRest":
      return advance(s);
    case "skip":
      return s.ex + 1 < s.list.length ? { ...s, screen: "exercise", ex: s.ex + 1, set: 1 } : { ...s, screen: "done" };
    case "reset":
      return { ...s, screen: "today", ex: 0, set: 1, meta: null };
  }
}

export function WorkoutApp({ plan, initialProgress }: { plan: Plan; initialProgress: Progress | null }) {
  const today = useToday();
  const [progress, setProgress] = useState(initialProgress);
  const [override, setOverride] = useState<{ week: number; session: Session } | null>(null);
  const [run, dispatch] = useReducer(reducer, { screen: "today", list: [], ex: 0, set: 1, left: plan.restSeconds, rest: plan.restSeconds, meta: null });
  const [guide, setGuide] = useState<SessionItem | null>(null);
  const [picker, setPicker] = useState<{ week: number; session: Session } | null>(null);
  const [toast, setToast] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const logged = useRef(false);
  const wakeLock = useRef<{ release: () => Promise<void> } | null>(null);

  // Rest countdown
  useEffect(() => {
    if (run.screen !== "rest") return;
    const t = setInterval(() => dispatch({ type: "tick" }), 1000);
    return () => clearInterval(t);
  }, [run.screen]);

  // Save the finished session once
  useEffect(() => {
    if (run.screen !== "done" || !run.meta || logged.current || !today) return;
    logged.current = true;
    wakeLock.current?.release().catch(() => {});
    const meta = run.meta;
    logSession({ today, week: meta.week, session: meta.session, oneOff: meta.oneOff }).then((res) => {
      if (res.ok) setProgress(res.data);
      else setToast({ tone: "error", text: `Couldn't save this session: ${res.error}` });
    });
  }, [run.screen, run.meta, today]);

  if (!today) return <p className="p-6 font-mono text-sm text-faint">Loading your plan…</p>;

  const pos = position(plan, progress, today);
  const monday = mondayOf(today);
  const kinds = schedule(pos.week);
  const todayKind = kinds[pos.day];
  const planSession = todayKind === "A" || todayKind === "B" ? todayKind : null;
  const current = override ?? (planSession && !pos.notStarted && !pos.finished ? { week: pos.week, session: planSession } : null);
  const list = current ? buildSession(plan, current.week, current.session) : [];
  const done = doneDays(progress?.log ?? [], pos.week, monday);
  const phase = phaseFor(plan, current?.week ?? pos.week);
  const total = totalWeeks(plan);

  const begin = (low: boolean) => {
    if (!current) return;
    logged.current = false;
    setToast(null);
    // Keep the screen awake during the workout, where supported.
    (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock
      ?.request("screen")
      .then((l) => (wakeLock.current = l))
      .catch(() => {});
    dispatch({ type: "start", list: low ? list.slice(0, 2) : list, rest: plan.restSeconds, meta: { ...current, oneOff: Boolean(override) } });
  };
  const exit = () => {
    wakeLock.current?.release().catch(() => {});
    dispatch({ type: "reset" });
  };

  const act = (fn: () => Promise<{ ok: true; data: Progress } | { ok: false; error: string }>, message: string) =>
    start(async () => {
      const res = await fn();
      if (res.ok) {
        setProgress(res.data);
        setOverride(null);
        setPicker(null);
        setToast({ tone: "ok", text: message });
      } else setToast({ tone: "error", text: res.error });
    });

  const cur = run.list[run.ex];
  const nextUp = run.screen === "rest" && cur ? (run.set < cur.sets ? `${cur.name} · set ${run.set + 1} of ${cur.sets}` : run.list[run.ex + 1] ? `${run.list[run.ex + 1].name} · set 1 of ${run.list[run.ex + 1].sets}` : "Finish") : "";

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-line bg-ink/90 px-4 py-2.5 backdrop-blur">
        <nav className="flex items-center gap-3 font-mono text-xs text-faint" aria-label="Workout">
          <span className="flex items-center gap-1.5">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Private
          </span>
          <Link href="/admin/workout/plan" className="hover:text-fg">Plan</Link>
          <Link href="/admin/workout/edit" className="hover:text-fg">Edit</Link>
        </nav>
        <button
          type="button"
          onClick={() => setPicker({ week: current?.week ?? pos.week, session: current?.session ?? "A" })}
          className="flex min-h-9 items-center gap-1.5 rounded-full border border-line-3 bg-panel px-3 font-mono text-xs"
          aria-label="Choose a week"
        >
          Week {pos.week} of {total}
          <svg className="h-3 w-3 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      </header>

      {/* TODAY */}
      {run.screen === "today" && (
        <main className="flex flex-1 flex-col gap-3.5 px-5 pt-5 pb-8">
          {toast && (
            <p role="status" className={`rounded-xl border px-3 py-2.5 text-sm ${toast.tone === "ok" ? "border-live/40 bg-live/10 text-live" : "border-warn-line bg-raised text-accent-2"}`}>
              {toast.text}
            </p>
          )}
          {override && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-accent px-3 py-2.5">
              <p className="text-sm text-accent-2">
                Just today: week {override.week} · Workout {override.session}. Your plan stays on week {pos.week}.
              </p>
              <button type="button" onClick={() => setOverride(null)} className="shrink-0 py-1 text-sm font-semibold text-accent">
                Undo
              </button>
            </div>
          )}

          <div>
            <p className="font-mono text-xs text-faint">
              {DAY_NAMES[pos.day]} · Week {current?.week ?? pos.week} · {phase.name}
            </p>
            <h1 className="mt-1.5 font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">
              {pos.notStarted && !override
                ? "Not started yet"
                : pos.finished && !override
                  ? "Plan complete"
                  : current
                    ? `Workout ${current.session}`
                    : todayKind === "rest"
                      ? "Rest day"
                      : todayKind === "long"
                        ? "Longer easy walk"
                        : "Walk day"}
            </h1>
            <p className="mt-1 text-muted">
              {pos.notStarted && !override
                ? `Your plan starts ${plan.startDate}. You can start now from the week picker.`
                : pos.finished && !override
                  ? `You've finished all ${total} weeks. Restart a week, or regenerate the plan from Edit.`
                  : current
                    ? `${list.length} exercises · about 30 min`
                    : todayKind === "rest"
                      ? "Recover. The 5-minute posture routine is still worth doing."
                      : phase.walk}
            </p>
          </div>

          <ol className="grid grid-cols-7 gap-1.5" aria-label={`Week ${pos.week}`}>
            {kinds.map((k, i) => {
              const isToday = i === pos.day;
              const isDone = done.has(i);
              const label = isDone ? "✓" : k === "walk" ? "Walk" : k === "long" ? "Walk+" : k === "rest" ? "Rest" : k;
              return (
                <li
                  key={i}
                  aria-current={isToday ? "date" : undefined}
                  className={`rounded-[10px] border py-2 text-center ${isToday ? (isDone ? "border-live bg-live/10" : "border-accent bg-accent") : "border-line-2 bg-panel"}`}
                >
                  <p className={`text-[11px] ${isToday && !isDone ? "text-ink/70" : "text-faint"}`}>{DAY_SHORT[i]}</p>
                  <p className={`font-mono text-xs font-medium ${isToday ? (isDone ? "text-live" : "text-ink") : isDone ? "text-live" : "text-fg-2"}`}>{label}</p>
                </li>
              );
            })}
          </ol>

          {current ? (
            <>
              <div className="rounded-2xl border border-line-2 bg-panel px-4 py-1.5">
                {list.map((e, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setGuide(e)}
                    className="flex w-full items-center justify-between gap-3 border-b border-line py-3 text-left"
                    aria-label={`How to do ${e.name}`}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{e.name}</span>
                      <span className="block text-[13px] text-muted-2">
                        {e.gear.join(" + ") || "Floor"} · <span className="text-accent">see how</span>
                        {e.missingGear.length > 0 && <span className="text-accent-2"> · needs {e.missingGear.join(", ")}</span>}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[13px] text-fg-2">
                      {e.sets} × {e.reps}
                    </span>
                  </button>
                ))}
                <p className="py-3 text-[13px] text-faint">Warm-up first: march in place, arm circles, 10 slow squats, 8 cat-cows.</p>
              </div>
              <Safety />
              <button type="button" onClick={() => begin(false)} className="min-h-[54px] rounded-[14px] bg-accent text-base font-semibold text-ink">
                {done.has(pos.day) && !override ? "Do it again" : "Start workout"}
              </button>
              <button type="button" onClick={() => begin(true)} className="min-h-11 rounded-[14px] border border-line-3 text-sm">
                Low-energy day: first two only
              </button>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-line-2 bg-panel p-4">
                <p className="mb-1.5 font-semibold">5-minute posture, any time today</p>
                <p className="text-sm text-muted-2">10 chin tucks · 10 wall slides · doorway chest stretch, 30 s each side</p>
              </div>
              <Safety />
              <button
                type="button"
                onClick={() => setPicker({ week: pos.week, session: "A" })}
                className="min-h-[50px] rounded-[14px] border border-line-3 font-semibold"
              >
                {pos.notStarted ? "Start the plan now" : "Do a workout anyway"}
              </button>
            </>
          )}
        </main>
      )}

      {/* EXERCISE */}
      {run.screen === "exercise" && cur && (
        <main className="flex flex-1 flex-col gap-3.5 px-5 pt-4 pb-6">
          <div className="flex gap-1" aria-hidden="true">
            {run.list.map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-sm ${i < run.ex ? "bg-live" : i === run.ex ? "bg-accent" : "bg-line-2"}`} />
            ))}
          </div>
          <div>
            <p className="font-mono text-xs text-faint">
              Exercise {run.ex + 1} of {run.list.length} · {cur.gear.join(" + ") || "Floor"}
            </p>
            <h1 className="mt-1.5 font-display text-[28px] leading-tight font-semibold tracking-[-0.02em]">{cur.name}</h1>
          </div>
          <ExerciseFigure figure={cur.figure} name={cur.name} />
          <div className="flex gap-3">
            <div className="flex-1 rounded-[14px] border border-line-2 bg-panel px-4 py-2.5">
              <p className="text-xs text-faint">Set</p>
              <p className="font-display text-[26px] font-semibold">
                {run.set}
                <span className="text-lg text-faint"> / {cur.sets}</span>
              </p>
            </div>
            <div className="flex-1 rounded-[14px] border border-line-2 bg-panel px-4 py-2.5">
              <p className="text-xs text-faint">Target</p>
              <p className="font-display text-[26px] font-semibold">{cur.reps}</p>
            </div>
          </div>
          {cur.note && <p className="rounded-xl border border-warn-line bg-raised px-3 py-2.5 text-sm text-accent-2">This week: {cur.note}</p>}
          <div className="rounded-[14px] border border-line-2 bg-panel px-4 py-3.5">
            <p className="mb-2 text-xs text-faint">How to</p>
            <ol className="flex list-decimal flex-col gap-1 pl-[18px] text-sm text-fg-2">
              {cur.cues.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ol>
            {cur.easier && (
              <p className="mt-3 text-[13px] text-muted-2">
                <b className="font-semibold text-live">Easier:</b> {cur.easier}
              </p>
            )}
          </div>
          <div className="mt-auto flex flex-col gap-2.5">
            <button type="button" onClick={() => dispatch({ type: "doneSet" })} className="min-h-[58px] rounded-[14px] bg-accent text-[17px] font-semibold text-ink">
              Done set {run.set}
            </button>
            <div className="flex justify-between">
              <button type="button" onClick={exit} className="min-h-11 px-1 text-sm text-faint">
                End workout
              </button>
              <button type="button" onClick={() => dispatch({ type: "skip" })} className="min-h-11 px-1 text-sm text-muted-2">
                Skip this exercise
              </button>
            </div>
          </div>
        </main>
      )}

      {/* REST */}
      {run.screen === "rest" && (
        <main className="flex flex-1 flex-col items-center justify-center gap-5 px-5 py-6 text-center">
          <p className="font-mono text-xs text-faint">Rest · breathe through your nose</p>
          <div className="relative h-[220px] w-[220px]">
            <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
              <circle cx="110" cy="110" r="96" fill="none" stroke="var(--line)" strokeWidth="10" />
              <circle
                cx="110"
                cy="110"
                r="96"
                fill="none"
                stroke="var(--live)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray="603"
                strokeDashoffset={Math.round(603 * (1 - Math.min(run.left, run.rest) / run.rest))}
                transform="rotate(-90 110 110)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center" role="timer" aria-live="off">
              <p className="font-display text-[56px] leading-none font-semibold">{run.left}</p>
              <p className="mt-1 text-[13px] text-faint">seconds</p>
            </div>
          </div>
          <div className="w-full rounded-[14px] border border-line-2 bg-panel px-4 py-3 text-left">
            <p className="text-xs text-faint">Up next</p>
            <p className="font-semibold">{nextUp}</p>
          </div>
          <div className="flex w-full gap-2.5">
            <button type="button" onClick={() => dispatch({ type: "addTime" })} className="min-h-[50px] flex-1 rounded-[14px] border border-line-3">
              +15 s
            </button>
            <button type="button" onClick={() => dispatch({ type: "endRest" })} className="min-h-[50px] flex-[2] rounded-[14px] bg-fg font-semibold text-ink">
              I&apos;m ready
            </button>
          </div>
        </main>
      )}

      {/* DONE */}
      {run.screen === "done" && run.meta && (
        <main className="flex flex-1 flex-col justify-center gap-4 px-6 py-8">
          <p className="font-mono text-xs text-live">Session complete</p>
          <h1 className="font-display text-[34px] leading-tight font-semibold tracking-[-0.02em]">Nice work. That&apos;s Workout {run.meta.session} done.</h1>
          <p className="text-accent-2">Hold off smoking for at least an hour: your heart and lungs are still recovering.</p>
          <p className="text-muted">
            {run.meta.oneOff
              ? `That was a one-off from week ${run.meta.week}. Your plan is still on week ${pos.week}.`
              : "Next up is a walk at a pace where you can still talk. Hit the top of every rep range twice? Add a little weight to the backpack next time."}
          </p>
          {toast?.tone === "error" && <p className="text-sm text-accent-2">{toast.text}</p>}
          <div className="rounded-[14px] border border-line-2 bg-panel p-4">
            <p className="mb-1.5 font-semibold">5-minute posture, any time today</p>
            <p className="text-sm text-muted-2">10 chin tucks · 10 wall slides · doorway chest stretch, 30 s each side</p>
          </div>
          <button type="button" onClick={exit} className="mt-2 min-h-[50px] rounded-[14px] border border-line-3">
            Back to today
          </button>
        </main>
      )}

      {/* GUIDE SHEET */}
      {guide && (
        <Sheet label={`${guide.name} guide`} onClose={() => setGuide(null)}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs text-faint">
                {guide.gear.join(" + ") || "Floor"} · {guide.sets} × {guide.reps}
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold tracking-[-0.02em]">{guide.name}</h2>
            </div>
            <CloseButton onClick={() => setGuide(null)} />
          </div>
          <ExerciseFigure figure={guide.figure} name={guide.name} />
          {guide.note && <p className="text-sm text-accent-2">This week: {guide.note}</p>}
          <ol className="flex list-decimal flex-col gap-1.5 pl-[18px] text-sm text-fg-2">
            {guide.cues.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ol>
          {guide.easier && (
            <p className="text-[13px] text-muted-2">
              <b className="font-semibold text-live">Easier:</b> {guide.easier}
            </p>
          )}
          <button type="button" onClick={() => setGuide(null)} className="min-h-12 rounded-[14px] bg-fg font-semibold text-ink">
            Got it
          </button>
        </Sheet>
      )}

      {/* WEEK PICKER */}
      {picker && (
        <Sheet label="Choose a week" onClose={() => setPicker(null)}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[22px] font-semibold">Choose a week</h2>
            <CloseButton onClick={() => setPicker(null)} />
          </div>
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
              const sel = n === picker.week;
              const now = n === pos.week && !pos.notStarted;
              const color = PHASE_COLORS[plan.phases.indexOf(phaseFor(plan, n)) % PHASE_COLORS.length];
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPicker({ ...picker, week: n })}
                  aria-pressed={sel}
                  aria-label={`Week ${n}${now ? ", current week" : ""}`}
                  className={`flex min-h-[52px] flex-col items-center justify-center rounded-[10px] border ${sel ? "text-ink" : now ? "border-fg" : "border-line-2"}`}
                  style={sel ? { background: color, borderColor: color } : undefined}
                >
                  <span className="font-mono text-[13px] font-medium">W{n}</span>
                  <span className="text-[10px]" style={sel ? undefined : { color: now ? "var(--fg)" : color }}>
                    {now ? "now" : "●"}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="-mt-1.5 flex flex-wrap gap-x-3.5 font-mono text-[11px] text-faint">
            {plan.phases.map((p, i) => (
              <span key={p.name}>
                <span style={{ color: PHASE_COLORS[i % PHASE_COLORS.length] }}>●</span> {p.name}
              </span>
            ))}
          </p>
          <div className="rounded-xl border border-line-2 bg-ink px-3.5 py-3">
            <p className="font-mono text-xs text-accent">
              Week {picker.week} · {phaseFor(plan, picker.week).name}
            </p>
            <p className="mt-1 text-[13px] text-muted-2">
              {phaseFor(plan, picker.week).focus}
              {picker.week <= plan.easyStart.weeks ? ` This week: ${plan.easyStart.maxSets} sets each.` : ""}
            </p>
          </div>
          <div role="radiogroup" aria-label="Session" className="flex gap-1 rounded-[10px] border border-line bg-ink p-[3px]">
            {(["A", "B"] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={picker.session === s}
                onClick={() => setPicker({ ...picker, session: s })}
                className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${picker.session === s ? "bg-fg text-ink" : "text-muted"}`}
              >
                Workout {s}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              const same = picker.week === pos.week && picker.session === planSession && !pos.notStarted && !pos.finished;
              setOverride(same ? null : picker);
              setPicker(null);
              setToast(null);
            }}
            className="min-h-[50px] rounded-[14px] bg-accent font-semibold text-ink"
          >
            Do week {picker.week} · Workout {picker.session} just today
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              picker.week === pos.week && !pos.notStarted
                ? act(() => restartCurrentWeek({ today }), `Week ${pos.week} restarted. You're back at its first session.`)
                : act(() => moveWeek({ today, week: picker.week }), `Plan moved to week ${picker.week} (${phaseFor(plan, picker.week).name}).`)
            }
            className="min-h-12 rounded-[14px] border border-line-3 disabled:opacity-50"
          >
            {pending ? "Saving…" : picker.week === pos.week && !pos.notStarted ? `Restart week ${pos.week}` : `Move my plan to week ${picker.week}`}
          </button>
          <p className="text-center text-xs text-faint">
            {picker.week === pos.week && !pos.notStarted
              ? "Clears this week's ticks and starts again from its first session."
              : `From now on you train week ${picker.week}, starting this week.`}
          </p>
        </Sheet>
      )}
    </div>
  );
}

function Safety() {
  return (
    <div className="flex items-start gap-2.5 rounded-[14px] border border-warn-line bg-raised px-3.5 py-3 text-[13px] text-accent-2">
      <svg className="mt-px h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 9v4M12 17h.01" />
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </svg>
      <span>No smoking for 2 hours before or 1 hour after. Stop if you feel sharp pain, chest pain or dizziness.</span>
    </div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line-3">
      ✕
    </button>
  );
}

function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60">
      <button type="button" aria-label="Close" onClick={onClose} className="flex-1 cursor-default" />
      <div role="dialog" aria-modal="true" aria-label={label} className="mx-auto flex max-h-[90dvh] w-full max-w-md flex-col gap-3.5 overflow-y-auto rounded-t-[22px] border-t border-line-2 bg-panel px-5 pt-2.5 pb-6">
        <span className="mx-auto h-1 w-10 rounded-sm bg-line-3" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
