import { useState } from 'react';
import { Check, Copy, FileSpreadsheet, FileText, Printer, Search, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { HistoryItem } from '@/types/calculator';
import { copyText, downloadFile, historyCsv, printTape, tapeText } from '@/lib/historyExport';

interface Props {
  /** Entries currently shown (already filtered by the search). */
  items: HistoryItem[];
  total: number;
  query: string;
  onQueryChange: (q: string) => void;
  onClear: () => void;
}

const btn =
  'p-1.5 rounded-md border border-border/50 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed';

/** One search + action bar shared by History and Paper Tape. Actions use whatever the search shows. */
export function HistoryActions({ items, total, query, onQueryChange, onClear }: Props) {
  const [copied, setCopied] = useState(false);
  const empty = items.length === 0;
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <div className="flex items-center gap-1 mb-2 shrink-0">
      <div className="relative flex-1 min-w-0">
        <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <input
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search numbers, notes, days…"
          aria-label="Search history"
          className="w-full pl-7 pr-6 py-1 text-xs rounded-md border border-border bg-inset text-foreground placeholder:text-muted-foreground outline-none focus:border-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            title="Clear search"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>
      {query && (
        <span className="text-[10px] font-mono text-muted-foreground px-1 shrink-0">
          {items.length}/{total}
        </span>
      )}
      <button
        type="button"
        className={btn}
        disabled={empty}
        title="Copy all"
        onClick={() => {
          navigator.clipboard.writeText(copyText(items));
          setCopied(true);
          toast.success(`Copied ${items.length} entries`);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        className={btn}
        disabled={empty}
        title="Export to Excel (.csv)"
        onClick={() => {
          downloadFile(`dockalc-history-${stamp}.csv`, historyCsv(items), 'text/csv;charset=utf-8');
          toast.success('Exported CSV for Excel');
        }}
      >
        <FileSpreadsheet className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className={btn}
        disabled={empty}
        title="Save as text tape (.txt)"
        onClick={() => {
          downloadFile(`dockalc-tape-${stamp}.txt`, tapeText(items), 'text/plain;charset=utf-8');
          toast.success('Saved text tape');
        }}
      >
        <FileText className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className={btn}
        disabled={empty}
        title="Print tape"
        onClick={() => {
          if (!printTape(items)) toast.error('Print window was blocked');
        }}
      >
        <Printer className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        className={`${btn} hover:text-destructive hover:bg-destructive/10`}
        disabled={total === 0}
        title="Clear all history"
        onClick={onClear}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
