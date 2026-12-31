import { Suspense } from "react";
import { Dashboard } from "@/components/admin/Dashboard";
import { requireAdmin } from "@/lib/auth";
import { readContentUncached } from "@/lib/content/store";
import { r2Config } from "@/lib/r2";

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="p-10 font-mono text-sm text-faint">Loading admin…</p>}>
      <AdminGate />
    </Suspense>
  );
}

async function AdminGate() {
  await requireAdmin(); // reads the session cookie; redirects to /admin/login if missing
  const content = await readContentUncached(); // always the latest, never a cached copy
  return <Dashboard initial={content} r2Ready={Boolean(r2Config())} />;
}
