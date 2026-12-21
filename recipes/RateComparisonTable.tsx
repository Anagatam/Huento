'use client';

import { useMemo, useState } from 'react';

export interface GroupPeriodCounts {
  id: string;
  label: string;
  previousCount: number;
  previousTotal: number;
  currentCount: number;
  currentTotal: number;
}

export interface RateComparisonTableProps {
  caption: string;
  countLabel: string;
  rateLabel: string;
  rows: GroupPeriodCounts[];
}

function pct(count: number, total: number): string {
  if (total <= 0) return '—';
  return `${((count / total) * 100).toFixed(1)}%`;
}

/**
 * Accessible dashboard widget comparing raw counts vs. conversion/attendance rates
 * across two periods. Allows toggling individual groups out of BOTH periods so totals reconcile.
 */
export function RateComparisonTable({ caption, countLabel, rateLabel, rows }: RateComparisonTableProps) {
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
  const [mode, setMode] = useState<'count' | 'rate'>('rate');

  const totals = useMemo(() => {
    const active = rows.filter((r) => !excluded.has(r.id));
    return active.reduce(
      (acc, r) => ({
        prevCount: acc.prevCount + r.previousCount,
        prevTotal: acc.prevTotal + r.previousTotal,
        curCount: acc.curCount + r.currentCount,
        curTotal: acc.curTotal + r.currentTotal
      }),
      { prevCount: 0, prevTotal: 0, curCount: 0, curTotal: 0 }
    );
  }, [rows, excluded]);

  const toggle = (id: string) => {
    setExcluded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Metric display" className="inline-flex rounded-md border border-border p-0.5">
          <button
            type="button"
            aria-pressed={mode === 'count'}
            onClick={() => setMode('count')}
            className={`min-h-9 rounded px-3 text-sm font-medium ${mode === 'count' ? 'bg-accent text-accent-fg' : 'text-muted'}`}
          >
            {countLabel}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'rate'}
            onClick={() => setMode('rate')}
            className={`min-h-9 rounded px-3 text-sm font-medium ${mode === 'rate' ? 'bg-accent text-accent-fg' : 'text-muted'}`}
          >
            {rateLabel}
          </button>
        </div>

        {excluded.size > 0 && (
          <button
            type="button"
            onClick={() => setExcluded(new Set())}
            className="text-sm font-medium text-accent underline underline-offset-4"
          >
            Include all ({rows.length})
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border bg-surface text-xs text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Group</th>
              <th scope="col" className="px-4 py-3 font-medium">Previous</th>
              <th scope="col" className="px-4 py-3 font-medium">Current</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Compare</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const isOut = excluded.has(r.id);
              return (
                <tr key={r.id} className={isOut ? 'opacity-45' : ''}>
                  <th scope="row" className="px-4 py-3 font-medium text-fg">{r.label}</th>
                  <td className="px-4 py-3 text-muted">
                    {mode === 'count' ? `${r.previousCount} / ${r.previousTotal}` : pct(r.previousCount, r.previousTotal)}
                  </td>
                  <td className="px-4 py-3 text-fg">
                    {mode === 'count' ? `${r.currentCount} / ${r.currentTotal}` : pct(r.currentCount, r.currentTotal)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggle(r.id)}
                      className="text-xs font-medium text-accent underline underline-offset-2"
                    >
                      {isOut ? 'Restore' : 'Exclude'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t border-border bg-surface font-semibold">
            <tr>
              <th scope="row" className="px-4 py-3">Included Total</th>
              <td className="px-4 py-3">
                {mode === 'count' ? `${totals.prevCount} / ${totals.prevTotal}` : pct(totals.prevCount, totals.prevTotal)}
              </td>
              <td className="px-4 py-3">
                {mode === 'count' ? `${totals.curCount} / ${totals.curTotal}` : pct(totals.curCount, totals.curTotal)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
