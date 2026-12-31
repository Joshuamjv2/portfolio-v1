"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** ← / → flip photos, Esc goes back to the series. */
export function ViewerKeys({ prev, next, close }: { prev: string | null; next: string | null; close: string }) {
  const router = useRouter();
  useEffect(() => {
    if (prev) router.prefetch(prev);
    if (next) router.prefetch(next);
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(el.tagName))) return;
      if (e.key === "ArrowLeft" && prev) router.push(prev, { scroll: false });
      else if (e.key === "ArrowRight" && next) router.push(next, { scroll: false });
      else if (e.key === "Escape") router.push(close);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, close, router]);
  return null;
}
