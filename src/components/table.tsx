import type { ReactNode } from "react";
export function Table({ head, rows, empty }: { head: string[]; rows: { key: string; cells: ReactNode[] }[]; empty: string }) {
  if (!rows.length) return <p className="rounded-[1.25rem] border-2 border-dashed border-line px-5 py-10 text-center text-soft">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-[1.25rem] border border-line bg-surface" tabIndex={0} role="region" aria-label={head.join(", ")}>
      <table className="w-full min-w-[44rem] text-left">
        <thead><tr className="border-b border-line text-soft">{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{rows.map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i} className="px-4 py-3 align-top">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
export function SearchBox({ q, label, button }: { q: string; label: string; button: string }) {
  return <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} aria-label={label} placeholder={label} className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-3" /><button className="min-h-12 rounded-xl bg-primary px-5 font-semibold text-white">{button}</button></form>;
}
