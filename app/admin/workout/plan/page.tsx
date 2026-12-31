import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { buildSession, position, proteinTarget, toISO } from "@/lib/workout/logic";
import { getPlan, getProgress } from "@/lib/workout/store";

export const metadata: Metadata = { title: "Workout plan" };

const PHASE_COLORS = ["var(--live)", "var(--accent)", "var(--sky)", "var(--accent-2)", "var(--muted)"];

export default function PlanPage() {
  return (
    <Suspense fallback={<p className="p-6 font-mono text-sm text-faint">Loading…</p>}>
      <Plan />
    </Suspense>
  );
}

async function Plan() {
  await requireAdmin();
  const [plan, progress] = await Promise.all([getPlan(), getProgress()]);
  const pos = position(plan, progress, toISO(new Date()));
  const protein = proteinTarget(plan.weightKg);
  const missing = new Set(plan.exercises.flatMap((e) => e.gear).filter((g) => !plan.equipment.some((x) => x.toLowerCase() === g.toLowerCase())));

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <span className="font-mono text-xs text-faint">Private · only you can see this</span>
          <nav className="flex gap-5 text-sm" aria-label="Workout">
            <Link href="/admin/workout" className="text-muted hover:text-fg">Today</Link>
            <span className="font-semibold">Plan</span>
            <Link href="/admin/workout/edit" className="text-muted hover:text-fg">Edit plan</Link>
            <Link href="/admin" className="text-muted hover:text-fg">Admin</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 pt-10 pb-20 sm:px-8">
        <p className="mb-2.5 font-mono text-xs text-accent">Workout · {pos.total} weeks</p>
        <h1 className="font-display text-[32px] leading-tight font-semibold tracking-[-0.03em] md:text-[40px]">Lean, not skinny. Straighter back.</h1>
        <p className="mt-3 max-w-[640px] text-muted">
          Build muscle while losing fat slowly, at a pace your lungs can keep up with. Three short workouts and three walks a week, getting a little harder each phase.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {plan.equipment.map((g) => (
            <span key={g} className="rounded-full border border-line-2 px-3 py-1 font-mono text-xs text-fg-2">{g}</span>
          ))}
          {[...missing].map((g) => (
            <span key={g} className="rounded-full border border-dashed border-warn-line px-3 py-1 font-mono text-xs text-accent-2">needs {g}</span>
          ))}
        </div>

        <section className="mt-10" aria-label="Weeks">
          <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            {Array.from({ length: pos.total }, (_, i) => i + 1).map((n) => {
              const pi = plan.phases.findIndex((p) => n >= p.from && n <= p.to);
              const color = PHASE_COLORS[pi % PHASE_COLORS.length];
              const cur = n === pos.week && !pos.notStarted;
              const past = n < pos.week;
              return (
                <li
                  key={n}
                  aria-current={cur ? "step" : undefined}
                  className={`rounded-lg border py-2.5 text-center font-mono text-xs ${cur ? "text-ink" : past ? "text-fg-2" : "text-faint"}`}
                  style={cur ? { background: color, borderColor: color } : { borderColor: past ? color : "var(--line-2)" }}
                >
                  W{n}
                </li>
              );
            })}
          </ol>
          <p className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs text-faint">
            {plan.phases.map((p, i) => (
              <span key={p.name}>
                <span style={{ color: PHASE_COLORS[i % PHASE_COLORS.length] }}>●</span> W{p.from}–{p.to} {p.name}
              </span>
            ))}
            <span className="text-accent">{pos.notStarted ? `Starts ${plan.startDate}` : `You're in week ${pos.week}`}</span>
            <span>Restart a week or train from any week: tap the week button on the Today screen.</span>
          </p>
        </section>

        <section className="mt-10 rounded-2xl border border-line-2 bg-panel p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-semibold">Every week</h2>
            <p className="text-[13px] text-faint">A/B swap each week: odd weeks A·B·A, even weeks B·A·B</p>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {[["Mon", "Workout A/B"], ["Tue", "Walk"], ["Wed", "Workout B/A"], ["Thu", "Walk"], ["Fri", "Workout A/B"], ["Sat", "Longer easy walk"], ["Sun", "Rest"]].map(([d, w]) => (
              <div key={d} className="rounded-xl border border-line-2 bg-ink p-3">
                <p className="text-xs text-faint">{d}</p>
                <p className="font-semibold">{w}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="mb-4 font-display text-2xl font-semibold tracking-[-0.02em]">Phases</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {plan.phases.map((p, i) => (
              <article key={p.name} className="flex flex-col gap-3.5 rounded-2xl border border-line-2 bg-panel p-5">
                <div>
                  <p className="font-mono text-xs" style={{ color: PHASE_COLORS[i % PHASE_COLORS.length] }}>Weeks {p.from}–{p.to}</p>
                  <h3 className="mt-1 font-display text-[22px] font-semibold">{p.name}</h3>
                  <p className="mt-1.5 text-sm text-muted-2">{p.focus}</p>
                </div>
                {(["A", "B"] as const).map((s) => (
                  <div key={s}>
                    <p className="mb-1.5 text-xs font-semibold text-muted">Workout {s}</p>
                    {buildSession(plan, Math.max(p.from, plan.easyStart.weeks + 1), s).map((x, j) => (
                      <div key={j} className="flex justify-between gap-3 border-t border-line py-1.5 text-sm">
                        <span>
                          {x.name}
                          {x.missingGear.length > 0 && <span className="text-accent-2"> · needs {x.missingGear.join(", ")}</span>}
                        </span>
                        <span className="shrink-0 font-mono text-xs text-muted-2">
                          {x.sets} × {x.reps}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
                <p className="mt-auto border-t border-line pt-2.5 text-[13px] text-faint">{p.walk}</p>
              </article>
            ))}
          </div>
          {plan.easyStart.weeks > 0 && (
            <p className="mt-3 text-sm text-faint">
              Weeks 1–{plan.easyStart.weeks}: at most {plan.easyStart.maxSets} sets of everything.
            </p>
          )}
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="How to progress">
            <li>Rest {plan.restSeconds} s between sets (60–90 s is fine).</li>
            <li>Top of the range on every set, two sessions running? Make it harder: more backpack weight, slower lowering, or the next variation.</li>
            <li>Low-energy day: just the first two exercises.</li>
            <li>Check the band for cracks before each use.</li>
          </Card>
          <Card title="Daily posture · 5 min">
            <li>10 chin tucks</li>
            <li>10 wall slides</li>
            <li>Doorway chest stretch, 30 s each side</li>
            <li>Get up every 30–45 min when sitting a lot</li>
          </Card>
          <Card title="Food">
            <li>
              Protein at every meal: {protein ? <b>about {protein} g a day</b> : "about 1.6 g per kg a day"}
              {!protein && <span className="text-faint"> (add your weight in Edit plan to see your number)</span>}.
            </li>
            <li>Normal meals. Cut soda, sweets, fried snacks and alcohol first.</li>
          </Card>
          <div className="rounded-2xl border border-warn-line bg-raised p-5">
            <h3 className="mb-2.5 font-display text-[17px] font-semibold text-accent-2">Safety</h3>
            <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-sm text-accent-2">
              <li>Walk at a pace where you can talk; add 5 min every 1–2 weeks.</li>
              <li>No smoking for at least <b>2 hours before</b> and <b>1 hour after</b> training.</li>
              <li>Stop for sharp pain, chest pain or dizziness.</li>
              <li>Back aches? Skip anything that makes it worse and see a doctor if it persists.</li>
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line-2 bg-panel p-5">
      <h3 className="mb-2.5 font-display text-[17px] font-semibold">{title}</h3>
      <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-sm text-fg-2">{children}</ul>
    </div>
  );
}
