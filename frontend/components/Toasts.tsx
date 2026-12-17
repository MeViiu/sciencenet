"use client";

export type Toast = { id: number; text: string; kind: "ok" | "err" };

export default function Toasts({ items }: { items: Toast[] }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map(t => <div key={t.id} className={`toast ${t.kind}`}>{t.kind === "ok" ? "✓" : "⚠"} {t.text}</div>)}
    </div>
  );
}
