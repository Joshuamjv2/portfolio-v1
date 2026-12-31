import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkoutEditor } from "@/components/workout/WorkoutEditor";
import { requireAdmin } from "@/lib/auth";
import { r2Config } from "@/lib/r2";
import { getPlan } from "@/lib/workout/store";

export const metadata: Metadata = { title: "Edit workout" };

export default function EditWorkoutPage() {
  return (
    <Suspense fallback={<p className="p-6 font-mono text-sm text-faint">Loading…</p>}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  await requireAdmin();
  return <WorkoutEditor initial={await getPlan()} r2Ready={Boolean(r2Config())} />;
}
