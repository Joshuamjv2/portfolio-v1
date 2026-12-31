import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkoutApp } from "@/components/workout/WorkoutApp";
import { requireAdmin } from "@/lib/auth";
import { getPlan, getProgress } from "@/lib/workout/store";

export const metadata: Metadata = { title: "Workout" };

export default function WorkoutPage() {
  return (
    <Suspense fallback={<p className="p-6 font-mono text-sm text-faint">Loading your plan…</p>}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireAdmin();
  const [plan, progress] = await Promise.all([getPlan(), getProgress()]);
  return <WorkoutApp plan={plan} initialProgress={progress} />;
}
