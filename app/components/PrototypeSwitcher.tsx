// PROTOTYPE — floating switcher for throwaway prototype routes. Hidden in production builds.
import { useEffect, type ReactNode } from "react";

export function PrototypeSwitcher({ options, current, onChange, extra }: {
  options: { key: string; label: string }[];
  current: string;
  onChange: (key: string) => void;
  extra?: ReactNode;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.key === current));
  const go = (d: number) => onChange(options[(idx + d + options.length) % options.length].key);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  if (import.meta.env.PROD) return null;
  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/90 p-1.5 text-sm text-white shadow-2xl ring-1 ring-white/20">
      <button onClick={() => go(-1)} className="rounded-full px-3 py-1.5 hover:bg-white/15">←</button>
      {options.map((o, i) => (
        <button key={o.key} onClick={() => onChange(o.key)} className={`rounded-full px-3 py-1.5 ${i === idx ? "bg-white font-semibold text-black" : "text-white/70 hover:bg-white/15"}`}>
          {o.label}
        </button>
      ))}
      <button onClick={() => go(1)} className="rounded-full px-3 py-1.5 hover:bg-white/15">→</button>
      {extra}
    </div>
  );
}
