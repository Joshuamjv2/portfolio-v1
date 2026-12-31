"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { createUpload } from "@/app/admin/actions";

export const inputCls =
  "w-full rounded-lg border border-line-2 bg-ink px-3 py-2.5 text-[15px] text-fg placeholder:text-faint/70 focus:border-accent focus:outline-none";

export type UploadFolder = "photos" | "blog" | "projects" | "music";

export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  const ticket = await createUpload({ name: file.name, type: file.type, size: file.size, folder });
  if (!ticket.ok) throw new Error(ticket.error);
  const res = await fetch(ticket.uploadUrl, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!res.ok) throw new Error(`Upload failed (${res.status}). Check the R2 bucket's CORS settings in the README.`);
  return ticket.publicUrl;
}

export function Field({ label, help, children }: { label: string; help?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-muted">
        {label}
      </label>
      {children(id)}
      {help && <p className="text-xs text-faint">{help}</p>}
    </div>
  );
}

export function TextField(props: { label: string; value: string; onChange: (v: string) => void; help?: string; placeholder?: string; type?: string; maxLength?: number }) {
  return (
    <Field label={props.label} help={props.help}>
      {(id) => (
        <input id={id} type={props.type ?? "text"} value={props.value} maxLength={props.maxLength} placeholder={props.placeholder} onChange={(e) => props.onChange(e.target.value)} className={inputCls} />
      )}
    </Field>
  );
}

export function TextArea(props: { label: string; value: string; onChange: (v: string) => void; help?: string; rows?: number; placeholder?: string; mono?: boolean }) {
  return (
    <Field label={props.label} help={props.help}>
      {(id) => (
        <textarea
          id={id}
          rows={props.rows ?? 4}
          value={props.value}
          placeholder={props.placeholder}
          onChange={(e) => props.onChange(e.target.value)}
          className={`${inputCls} resize-y ${props.mono ? "font-mono text-sm leading-relaxed" : ""}`}
        />
      )}
    </Field>
  );
}

/** A list of short strings, edited one per line. */
export function LinesField(props: { label: string; value: string[]; onChange: (v: string[]) => void; help?: string; rows?: number; commaSeparated?: boolean }) {
  const [draft, setDraft] = useState(props.value.join(props.commaSeparated ? ", " : "\n"));
  const split = (s: string) =>
    (props.commaSeparated ? s.split(",") : s.split("\n")).map((x) => x.trim()).filter(Boolean);
  return (
    <Field label={props.label} help={props.help ?? (props.commaSeparated ? "Separate with commas" : "One per line")}>
      {(id) =>
        props.commaSeparated ? (
          <input id={id} value={draft} onChange={(e) => { setDraft(e.target.value); props.onChange(split(e.target.value)); }} className={inputCls} />
        ) : (
          <textarea id={id} rows={props.rows ?? 4} value={draft} onChange={(e) => { setDraft(e.target.value); props.onChange(split(e.target.value)); }} className={`${inputCls} resize-y`} />
        )
      }
    </Field>
  );
}

export function Toggle({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-line-2 bg-ink px-3.5 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {help && <p className="text-xs text-faint">{help}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`flex h-7 w-12 flex-none rounded-full p-[3px] transition-colors ${checked ? "justify-end bg-live" : "justify-start bg-line-3"}`}
      >
        <span className="h-[22px] w-[22px] rounded-full bg-ink" />
      </button>
    </div>
  );
}

export function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      {(id) => (
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function ImageField({ label, value, onChange, folder, help }: { label: string; value: string; onChange: (v: string) => void; folder: UploadFolder; help?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Field label={label} help={help ?? "Upload an image, or paste a link / a /images/… path"}>
      {(id) => (
        <div className="flex flex-col gap-2">
          <div className="flex gap-3">
            <div className="h-16 w-24 flex-none overflow-hidden rounded-lg border border-line-2 bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {value && <img src={value} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or /images/…" className={inputCls} />
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="rounded-md border border-line-3 px-3 py-1.5 text-sm hover:border-fg/40 disabled:opacity-50">
                  {busy ? "Uploading…" : "Upload image"}
                </button>
                {value && (
                  <button type="button" onClick={() => onChange("")} className="rounded-md px-3 py-1.5 text-sm text-faint hover:text-accent-2">
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setBusy(true);
              setError("");
              try {
                onChange(await uploadImage(file, folder));
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setBusy(false);
              }
            }}
          />
          {error && <p className="text-xs text-accent-2">{error}</p>}
        </div>
      )}
    </Field>
  );
}

/** Generic ordered list editor: add, remove, move up/down, collapse. */
export function ListEditor<T>({
  items,
  onChange,
  title,
  make,
  render,
  addLabel = "Add",
  max,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  title: (item: T, index: number) => string;
  make: () => T;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
  addLabel?: string;
  max?: number;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(items.length ? 0 : null);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    setOpenIndex(j);
  };
  return (
    <div className="flex flex-col gap-3">
      {items.map((item, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-line-2 bg-panel">
          <div className="flex items-center gap-2 px-4 py-3">
            <button type="button" onClick={() => setOpenIndex(openIndex === i ? null : i)} aria-expanded={openIndex === i} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</span>
              <span className="truncate font-medium">{title(item, i) || "Untitled"}</span>
            </button>
            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="h-9 w-9 rounded-md text-faint hover:bg-raised hover:text-fg disabled:opacity-30">↑</button>
            <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="h-9 w-9 rounded-md text-faint hover:bg-raised hover:text-fg disabled:opacity-30">↓</button>
            <button
              type="button"
              aria-label="Delete"
              onClick={() => {
                if (!confirm(`Delete “${title(item, i) || "this item"}”? You can still undo by not saving.`)) return;
                onChange(items.filter((_, j) => j !== i));
                setOpenIndex(null);
              }}
              className="h-9 w-9 rounded-md text-faint hover:bg-raised hover:text-accent-2"
            >
              ✕
            </button>
          </div>
          {openIndex === i && (
            <div className="flex flex-col gap-4 border-t border-line px-4 py-5">
              {render(item, (patch) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))), i)}
            </div>
          )}
        </div>
      ))}
      {(max === undefined || items.length < max) && (
        <button
          type="button"
          onClick={() => {
            onChange([...items, make()]);
            setOpenIndex(items.length);
          }}
          className="rounded-xl border border-dashed border-line-3 py-3 text-sm text-muted hover:border-accent hover:text-accent"
        >
          + {addLabel}
        </button>
      )}
    </div>
  );
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
