import type { HistoryItem } from '@/types/calculator';

// One place for searching, copying, exporting and printing History / Paper Tape (both show the same entries).

const equation = (h: HistoryItem) => {
  const raw = (h.runningEquation || h.expression).trim();
  // A running equation that ends on an operator ("3 +") is unfinished; fall back to the expression.
  return /[+\-×*÷/%]$/.test(raw) ? h.expression || raw : raw;
};

/** History is stored newest first; exports read oldest first like a tape. */
const oldestFirst = (items: HistoryItem[]) => [...items].reverse();

export function filterHistory(items: HistoryItem[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((h) =>
    [equation(h), h.result, h.note ?? '', new Date(h.timestamp).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })]
      .join(' ')
      .toLowerCase()
      .includes(q),
  );
}

export const runningSum = (items: HistoryItem[]) =>
  items.reduce((acc, h) => {
    const n = parseFloat(h.result.replace(/,/g, ''));
    return Number.isNaN(n) ? acc : acc + n;
  }, 0);

const fmtSum = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 6 });

/** Numbered lines with notes, for pasting anywhere. */
export function copyText(items: HistoryItem[]) {
  return oldestFirst(items)
    .map((h, i) => `${i + 1}. ${equation(h)} = ${h.result}${h.note ? `  [${h.note}]` : ''}`)
    .join('\n');
}

/** Spreadsheet-ready CSV (opens straight into Excel, oldest first). */
export function historyCsv(items: HistoryItem[]) {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = oldestFirst(items).map((h) => {
    const d = new Date(h.timestamp);
    return [d.toLocaleDateString(), d.toLocaleTimeString(), equation(h), h.result.replace(/,/g, ''), h.note ?? '', h.mode].map(q).join(',');
  });
  // BOM so Excel reads symbols like × and ÷ correctly
  return `﻿${['Date', 'Time', 'Equation', 'Result', 'Note', 'Mode'].map(q).join(',')}\n${rows.join('\n')}`;
}

/** Paper-tape style text file. */
export function tapeText(items: HistoryItem[]) {
  const list = oldestFirst(items);
  const line = '='.repeat(52);
  const body = list
    .map((h, i) => {
      const time = new Date(h.timestamp).toLocaleString();
      return `[${String(i + 1).padStart(3, '0')}] ${time}\n      ${equation(h)}\n      = ${h.result}${h.note ? `\n      # ${h.note}` : ''}`;
    })
    .join('\n');
  return `${line}\nDOCKALC PAPER TAPE   ${new Date().toLocaleString()}\n${line}\n${body}\n${line}\nEntries: ${list.length}   Running sum: ${fmtSum(runningSum(list))}\n`;
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Opens a receipt-style print window. Returns false if the window was blocked. */
export function printTape(items: HistoryItem[]) {
  const w = window.open('', '_blank', 'width=450,height=600');
  if (!w) return false;
  const list = oldestFirst(items);
  w.document.write(`<!DOCTYPE html><html><head><title>Dockalc Paper Tape</title><style>
    body{font-family:'Courier New',monospace;padding:24px;color:#111;max-width:380px;margin:0 auto}
    h2{text-align:center;margin:0 0 6px;font-size:16px;border-bottom:2px dashed #333;padding-bottom:8px}
    .date{text-align:center;font-size:11px;margin-bottom:16px;color:#555}
    .item{margin-bottom:10px;padding-bottom:8px;border-bottom:1px dotted #ccc}
    .eq{font-weight:bold;font-size:13px}.res{text-align:right;font-size:14px;font-weight:bold}
    .note{font-style:italic;font-size:11px;color:#444;margin-top:2px}
    .sum{margin-top:20px;border-top:2px solid #000;padding-top:10px;font-weight:bold}
  </style></head><body><h2>DOCKALC PAPER TAPE</h2><div class="date">${new Date().toLocaleString()}</div>
  ${list
    .map(
      (h, i) =>
        `<div class="item"><div>#${i + 1} (${new Date(h.timestamp).toLocaleTimeString()})</div><div class="eq">${esc(equation(h))}</div><div class="res">= ${esc(h.result)}</div>${h.note ? `<div class="note">${esc(h.note)}</div>` : ''}</div>`,
    )
    .join('')}
  <div class="sum"><div>ENTRIES: ${list.length}</div><div>RUNNING SUM: ${fmtSum(runningSum(list))}</div></div>
  <script>window.onload=function(){window.print()}</script></body></html>`);
  w.document.close();
  return true;
}
