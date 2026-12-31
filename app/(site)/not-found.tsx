import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[1040px] flex-col items-start justify-center px-5 sm:px-8">
      <p className="font-mono text-[13px] text-accent">404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">This page doesn&apos;t exist.</h1>
      <Link href="/" className="mt-8 rounded-[10px] bg-accent px-5 py-3 font-semibold text-ink">Back home</Link>
    </main>
  );
}
