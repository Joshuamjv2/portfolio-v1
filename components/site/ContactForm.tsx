"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendContact, type ContactState } from "@/app/actions/contact";
import { Turnstile } from "@/components/Turnstile";

const field =
  "w-full rounded-[10px] border border-line-2 bg-ink px-3.5 py-3 text-[15px] text-fg placeholder:text-faint/80 focus:border-accent focus:outline-none";

export function ContactForm() {
  // Count attempts so the Turnstile widget resets after each send (tokens are single-use).
  const [state, action, pending] = useActionState<ContactState & { attempt: number }, FormData>(
    async (prev, form) => ({ ...(await sendContact(prev, form)), attempt: prev.attempt + 1 }),
    { status: "idle", message: "", attempt: 0 },
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-[1_1_180px] flex-col gap-2 text-sm text-muted">
          Name
          <input name="name" required maxLength={120} autoComplete="name" placeholder="Ada Lovelace" className={field} />
        </label>
        <label className="flex flex-[1_1_180px] flex-col gap-2 text-sm text-muted">
          Email
          <input name="email" type="email" required maxLength={200} autoComplete="email" placeholder="you@company.com" className={field} />
        </label>
      </div>
      <label className="flex flex-col gap-2 text-sm text-muted">
        What are you building?
        <textarea name="message" required minLength={10} maxLength={5000} rows={5} placeholder="Tell me about the project…" className={`${field} resize-y`} />
      </label>
      {/* Honeypot, hidden from people and screen readers */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Company <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <Turnstile resetKey={state.attempt} />
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-[10px] bg-accent px-4 py-3.5 font-semibold text-ink transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
      <p role="status" aria-live="polite" className={`min-h-5 text-sm ${state.status === "error" ? "text-accent-2" : "text-live"}`}>
        {state.message}
      </p>
    </form>
  );
}
