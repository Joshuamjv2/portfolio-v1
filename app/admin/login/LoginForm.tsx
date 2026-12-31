"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions";
import { Turnstile } from "@/components/Turnstile";

export function LoginForm({ configured }: { configured: boolean }) {
  // Count attempts so the Turnstile widget resets after each try (tokens are single-use).
  const [state, action, pending] = useActionState<LoginState & { attempt: number }, FormData>(
    async (prev, form) => ({ ...(await login(prev, form)), attempt: prev.attempt + 1 }),
    { error: "", attempt: 0 },
  );
  if (!configured)
    return (
      <p className="rounded-xl border border-warn-line bg-raised p-4 text-sm text-accent-2">
        Set <code>ADMIN_PASSWORD</code> and <code>SESSION_SECRET</code> (32+ characters) in your environment variables, then redeploy.
      </p>
    );
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm text-muted">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          autoFocus
          className="rounded-lg border border-line-2 bg-panel px-3.5 py-3 text-fg focus:border-accent focus:outline-none"
        />
      </label>
      <Turnstile resetKey={state.attempt} />
      <button type="submit" disabled={pending} className="rounded-lg bg-accent py-3 font-semibold text-ink disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p role="alert" className="min-h-5 text-sm text-accent-2">{state.error}</p>
    </form>
  );
}
