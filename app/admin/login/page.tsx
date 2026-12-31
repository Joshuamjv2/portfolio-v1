import { Suspense } from "react";
import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-3xl font-semibold tracking-tight">Admin</h1>
        <p className="mt-1 mb-8 text-muted-2">Sign in to edit your site.</p>
        <Suspense fallback={null}>
          <Gate />
        </Suspense>
      </div>
    </main>
  );
}

async function Gate() {
  if (await isAdmin()) redirect("/admin");
  return <LoginForm configured={adminConfigured()} />;
}
