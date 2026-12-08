import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface PickerItem {
  id: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  title?: string;
}

/**
 * One button showing the current category; clicking it opens every category in a grid.
 * Used by Converter and Finance. `children` render under the button (the menu covers them while open).
 */
export function CategoryPicker({
  items,
  activeId,
  onSelect,
  children,
}: {
  items: PickerItem[];
  activeId: string;
  onSelect: (id: string) => void;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = items.find((i) => i.id === activeId) ?? items[0];
  const ActiveIcon = active.icon;

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative w-full shrink-0 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="self-start flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer transition-all bg-primary text-primary-foreground border-primary"
        title="Choose a category"
      >
        <ActiveIcon className="w-3.5 h-3.5 shrink-0" />
        <span>{active.label}</span>
        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {children}
      {open && (
        <div className="absolute left-0 right-0 top-8 z-50 p-1.5 rounded-lg border border-border bg-popover shadow-lg grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isSelected = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  setOpen(false);
                }}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs font-semibold cursor-pointer min-w-0 transition-colors ${
                  isSelected ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                }`}
                title={item.title}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="text-left leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
