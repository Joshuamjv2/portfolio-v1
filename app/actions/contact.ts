"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getContent } from "@/lib/content/store";
import { verifyTurnstile } from "@/lib/turnstile";

export type ContactState = { status: "idle" | "ok" | "error"; message: string };

const schema = z.object({
  name: z.string().trim().min(1, "Please add your name").max(120),
  email: z.string().trim().email("That email doesn't look right").max(200),
  message: z.string().trim().min(10, "Tell me a little more (10+ characters)").max(5000),
});

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  // Honeypot: real people never fill this hidden field.
  if (String(form.get("company") ?? "").length > 0) return { status: "ok", message: "Thanks! I'll get back to you soon." };

  const parsed = schema.safeParse({ name: form.get("name"), email: form.get("email"), message: form.get("message") });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  const human = await verifyTurnstile(String(form.get("cf-turnstile-response") ?? "") || null, ip);
  if (!human) return { status: "error", message: "Couldn't verify you're human. Please try again." };

  const apiKey = process.env.RESEND_API_KEY;
  const { profile } = await getContent();
  const to = process.env.CONTACT_TO_EMAIL || profile.email;
  const from = process.env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>";
  if (!apiKey) {
    console.warn("[contact] RESEND_API_KEY missing; message not sent:", parsed.data);
    return { status: "error", message: `The form isn't connected yet. Email me at ${profile.email}.` };
  }

  const { name, email, message } = parsed.data;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `Portfolio message from ${name}`,
      text: `${message}\n\n— ${name} <${email}>`,
      html: `<p>${escape(message).replace(/\n/g, "<br>")}</p><p>— ${escape(name)} &lt;${escape(email)}&gt;</p>`,
    }),
  });
  if (!res.ok) {
    console.error("[contact] Resend error", res.status, await res.text());
    return { status: "error", message: `Something went wrong sending that. Email me at ${profile.email}.` };
  }
  return { status: "ok", message: "Thanks! Your message is on its way. I'll get back to you soon." };
}
