import { getDisplayColorVars } from '@/lib/themes';
import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import type {
  CalcMode,
  AngleUnit,
  NumberBase,
  BitWidth,
  CalculatorTheme,
  CalculatorSettings,
} from '@/types/calculator';
import { formatDisplayNumber } from '@/lib/mathEngine';
import { getCornerRadiusClasses } from '@/lib/cornerRadius';
import { isPrimeNumber, isFibonacciNumber } from '@/lib/numberMagic';
import { toExactFraction, toExactRadical } from '@/lib/exactMath';
import { toast } from 'sonner';

interface DisplayProps {
  display: string;
  expression: string;
  runningEquation?: string;
  mode: CalcMode;
  angleUnit: AngleUnit;
  onToggleAngleUnit: () => void;
  base: NumberBase;
  onSetBase: (b: NumberBase) => void;
  bitWidth: BitWidth;
  onSetBitWidth: (w: BitWidth) => void;
  programmerBigInt: bigint;
  onToggleBit: (index: number) => void;
  hasMemoryValue: boolean;
  onToggleMemory: () => void;
  theme: CalculatorTheme;
  settings: CalculatorSettings;
  parenthesisDepth: number;
  onBackspace?: () => void;
  onClear?: () => void;
  rpnStack?: string[];
  onInsertExact?: (val: string) => void;
}

// Display text sizes, shared with the live preview in Settings > Style.
export const getMainFontSizePx = (len: number, scale: number) => {
  let basePx = 60; // 60px at 100% for short numbers (e.g. '0')
  if (len > 22) basePx = 24;
  else if (len > 18) basePx = 28;
  else if (len > 14) basePx = 35;
  else if (len > 10) basePx = 42;
  else if (len > 6) basePx = 50;
  else if (len > 4) basePx = 55;
  return Math.round(basePx * (scale || 1.0));
};
export const getEquationFontSizePx = (scale: number) => Math.round(16 * (scale || 1.0));

// Numbers grow with the display's width: the base size fits a 340px-wide display, and wider windows scale it up to 1.5×.
const DISPLAY_BASE_WIDTH = 340;
export const scaledFont = (px: number) => `clamp(${px}px, ${((px * 100) / DISPLAY_BASE_WIDTH).toFixed(2)}cqw, ${Math.round(px * 1.5)}px)`;
const getEquationLabelFontSizePx = (scale: number) => Math.round(11 * (scale || 1.0));

export const Display: React.FC<DisplayProps> = ({
  display,
  expression,
  runningEquation,
  mode,
  angleUnit,
  onToggleAngleUnit,
  base,
  onSetBase,
  bitWidth,
  onSetBitWidth,
  programmerBigInt,
  onToggleBit,
  hasMemoryValue,
  onToggleMemory,
  theme,
  settings,
  parenthesisDepth,
  onBackspace,
  onClear,
  rpnStack,
  onInsertExact,
}: DisplayProps & { onInsertExact?: (val: string) => void }) => {
  const [copied, setCopied] = useState(false);
  const touchStartX = React.useRef<number | null>(null);
  const touchStartY = React.useRef<number | null>(null);

  // Exact Fraction and Radical representation detection
  const numericVal = Number(display);
  const exactFraction = React.useMemo(() => {
    return !isNaN(numericVal) && isFinite(numericVal) ? toExactFraction(numericVal) : null;
  }, [numericVal]);

  const exactRadical = React.useMemo(() => {
    return !isNaN(numericVal) && isFinite(numericVal) ? toExactRadical(numericVal) : null;
  }, [numericVal]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    const deltaX = endX - touchStartX.current;
    const deltaY = endY - touchStartY.current;

    // Horizontal swipe threshold: 28px (left or right swipe deletes last digit)
    if (Math.abs(deltaX) > 28 && Math.abs(deltaX) > Math.abs(deltaY) * 1.1) {
      if (onBackspace) {
        onBackspace();
        if (settings.vibrateEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(20);
        }
      }
    } else if (deltaY > 36 && Math.abs(deltaY) > Math.abs(deltaX) * 1.1) {
      // Downward swipe clears entry
      if (onClear) {
        onClear();
        if (settings.vibrateEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([15, 30, 15]);
        }
        toast.info('Cleared display', { duration: 1200 });
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const formattedDisplay =
    mode === 'programmer'
      ? display
      : formatDisplayNumber(display, {
          thousandsSeparator: settings.thousandsSeparator,
          decimalPlaces: settings.decimalPlaces,
          notation: settings.notation,
        });

  const handleCopy = () => {
    navigator.clipboard.writeText(display);
    setCopied(true);
    toast.success('Copied to clipboard', { description: display });
    setTimeout(() => setCopied(false), 1500);
  };

  const isNordic = theme.id === 'nordic-light';
  const cornerClasses = getCornerRadiusClasses(settings.cornerRadius || 'extra');

  // Number Magic & Easter Egg checks
  const currentNum = Number(display);
  const isValidInteger = !isNaN(currentNum) && Number.isInteger(currentNum) && currentNum > 0 && currentNum < 100000000;
  const isPrime = (settings.numberMagicBadges ?? true) && isValidInteger && isPrimeNumber(currentNum);
  const isFib = (settings.numberMagicBadges ?? true) && isValidInteger && isFibonacciNumber(currentNum);
  const isHitchhiker42 = (settings.hitchhiker42Enabled ?? true) && (display === '42' || display === '42.0');

  return (
    <div className="flex flex-col gap-1 w-full">
      {/* Calculation Display Shell (Switches to clean light mode with matching text in Nordic theme) */}
      <div
        style={getDisplayColorVars(theme.id)}
        className={`relative [container-type:inline-size] ${cornerClasses.card} p-3 sm:p-3.5 border transition-all ${
          `${theme.classes.displayBg} ${theme.classes.displayText} shadow-inner`
        } ${
          settings.funMatrixGlow
            ? 'shadow-[0_0_24px_rgba(59,130,246,0.35)] ring-1 ring-primary/50'
            : ''
        } flex flex-col justify-between min-h-[140px] sm:min-h-[160px] md:min-h-[175px] w-full overflow-hidden`}
      >
        {/* Top Header Row of Display: Left Base/Mode indicator, Right Copy Button */}
        <div className="flex items-center justify-between text-xs font-mono select-none gap-1">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-x-auto whitespace-nowrap scrollbar-none pr-1">
            {mode === 'programmer' ? (
              <div className="flex items-center gap-1">
                {(['HEX', 'DEC', 'OCT', 'BIN'] as NumberBase[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => onSetBase(b)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                      base === b
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : isNordic
                        ? 'text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]'
                        : 'text-[var(--display-dim)] hover:text-[var(--display-text)]'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            ) : mode !== 'scientific' ? (
              // Scientific shows its angle unit on the toggle button below instead.
              <span className={`text-xs font-mono font-semibold tracking-wider uppercase ${isNordic ? 'text-[#475569]' : 'text-[var(--display-dim)]'}`}>
                DEC
              </span>
            ) : null}

            {mode === 'scientific' && (
              <button
                type="button"
                onClick={onToggleAngleUnit}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors cursor-pointer ${
                  isNordic
                    ? 'bg-[#E2E8F0] hover:bg-[#CBD5E1] text-[#0F172A]'
                    : 'bg-white/10 hover:bg-white/20 text-[var(--display-text)]'
                }`}
                title="Cycle angle unit (DEG, RAD, GRAD)"
              >
                {angleUnit}
              </button>
            )}

            {settings.rpnMode && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-bold border transition-colors ${
                  'bg-primary/20 text-primary border-primary/40'
                }`}
                title={`RPN Mode active${rpnStack ? ` (Stack count: ${rpnStack.length})` : ''}`}
              >
                RPN{rpnStack && rpnStack.length > 0 ? ` [${rpnStack.length}]` : ''}
              </span>
            )}

            {hasMemoryValue && (
              <button
                type="button"
                onClick={onToggleMemory}
                className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-primary/20 text-primary border border-primary/30"
                title="Memory has value"
              >
                M
              </button>
            )}

            {/* Number Magic: Prime Badge */}
            {isPrime && (
              <span
                className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/40 shadow-xs"
                title="Prime Number Result"
              >
                💎 Prime
              </span>
            )}

            {/* Number Magic: Fibonacci Badge */}
            {isFib && (
              <span
                className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40 shadow-xs"
                title="Fibonacci Number Result"
              >
                🌀 Fibonacci
              </span>
            )}

            {/* Hitchhiker's 42 Easter Egg */}
            {isHitchhiker42 && (
              <span
                className="flex items-center gap-1 px-2 py-0.2 rounded-full text-[10px] font-bold bg-indigo-500/25 text-indigo-200 border border-indigo-400/50 animate-pulse shadow-xs"
                title="Hitchhiker's Guide: The Answer to Life, the Universe, and Everything"
              >
                <span>🌌</span>
                <span className="hidden sm:inline">The Answer: 42</span>
              </span>
            )}
          </div>

          {/* Copy Button (top right icon in screenshot) */}
          <button
            type="button"
            onClick={handleCopy}
            className={`p-1 rounded transition-colors cursor-pointer ${
              isNordic
                ? 'text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]'
                : 'text-[var(--display-dim)] hover:text-[var(--display-text)] hover:bg-white/10'
            }`}
            title="Copy current value to clipboard"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Dedicated Running Equation Bar (Top Position) */}
        {settings.showEquationBar !== false && settings.equationBarPosition === 'top' && (
          <div className={`my-1 min-h-[32px] sm:min-h-[36px] px-2.5 py-1 rounded-lg border flex items-center justify-between select-text transition-all ${
            isNordic
              ? 'border-[#CBD5E1] bg-[#E2E8F0]/80 text-[#0F172A] shadow-xs'
              : 'border-white/10 bg-white/[0.07] text-[var(--display-text)] shadow-xs'
          }`}>
            <span
              style={{ fontSize: `${getEquationLabelFontSizePx(settings.displayFontScale ?? 1.0)}px` }}
              className={`font-mono font-bold uppercase tracking-wider shrink-0 flex items-center select-none ${
                isNordic
                  ? 'text-[#475569]'
                  : 'text-[var(--display-dim)]'
              }`}
            >
              Equation
            </span>
            <span
              style={{ fontSize: scaledFont(getEquationFontSizePx(settings.displayFontScale ?? 1.0)) }}
              className={`font-mono font-medium overflow-x-auto whitespace-nowrap scrollbar-none ml-2 text-right flex-1 ${
                isNordic ? 'text-[#0F172A]' : 'text-[var(--display-text)]'
              }`}
            >
              {runningEquation || expression || (display !== '0' ? display : '0')}
            </span>
          </div>
        )}

        {/* Expression Line / RPN Stack View */}
        <div className={`h-4 sm:h-4.5 overflow-x-auto overflow-y-hidden text-right text-[11px] sm:text-xs font-medium whitespace-nowrap scrollbar-none select-text ${
          isNordic ? 'text-[#64748B]' : 'text-[var(--display-dim)]'
        }`}>
          {settings.rpnMode && rpnStack && rpnStack.length > 0 ? (
            <span className="font-mono text-[11px] flex items-center justify-end gap-1.5">
              <span className={`text-[10px] font-bold ${
                'text-primary'
              }`}>Y:</span>
              <span className={isNordic ? 'text-[#0F172A] font-semibold' : 'text-[var(--display-text)] font-semibold'}>
                {rpnStack[rpnStack.length - 1]}
              </span>
              {rpnStack.length > 1 && (
                <>
                  <span className="opacity-30">|</span>
                  <span className={`text-[10px] font-bold opacity-75 ${
                    'text-primary'
                  }`}>Z:</span>
                  <span className={isNordic ? 'text-[#334155]' : 'text-[var(--display-text)]'}>
                    {rpnStack[rpnStack.length - 2]}
                  </span>
                </>
              )}
            </span>
          ) : (
            expression || '\u00A0'
          )}
        </div>

        {/* Main Result Line with Touch Swipe Support */}
        <div
          key={settings.funNumberRoll ? formattedDisplay : undefined}
          onClick={handleCopy}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          title="Click to copy"
          style={{
            fontSize: scaledFont(getMainFontSizePx(formattedDisplay.length, settings.displayFontScale ?? 1.0)),
            lineHeight: 1.08,
            fontWeight: 'var(--app-number-font-weight, 500)',
          }}
          className={`flex-1 flex items-center justify-end tracking-tight text-right overflow-x-auto overflow-y-hidden whitespace-nowrap cursor-pointer select-text py-1 my-auto transition-all touch-pan-y ${
            settings.funNumberRoll ? 'animate-in fade-in-50 zoom-in-95 duration-100' : ''
          } ${
            isNordic ? 'text-[#0F172A]' : 'text-[var(--display-text)]'
          }`}
        >
          {formattedDisplay}
        </div>

        {/* Exact Fraction & Radical Simplification Strip */}
        {settings.showExactFraction === true && (exactFraction || exactRadical) && (
          <div className={`flex items-center justify-between gap-1.5 py-1 px-2.5 my-1 rounded-lg border text-[11px] font-mono select-none transition-all ${
            isNordic
              ? 'bg-[#E2E8F0]/90 border-[#CBD5E1] text-[#0F172A] shadow-xs'
              : 'bg-white/[0.06] border-white/10 text-[var(--display-text)] shadow-xs'
          }`}>
            <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
              {exactFraction && (
                <span className="flex items-center gap-1.5 text-primary font-semibold">
                  <span className={`text-[10px] uppercase tracking-wider font-sans ${isNordic ? 'text-[#475569]' : 'text-[var(--display-dim)]'}`}>
                    Fraction:
                  </span>
                  <span className="font-bold underline decoration-primary/50">{exactFraction.vulgar}</span>
                  {exactFraction.fraction !== exactFraction.vulgar && (
                    <span className={`text-[10px] ${isNordic ? 'text-[#64748B]' : 'text-[var(--display-dim)]'}`}>
                      ({exactFraction.fraction})
                    </span>
                  )}
                </span>
              )}
              {exactFraction && exactRadical && (
                <span className={isNordic ? 'text-[#94A3B8]' : 'text-[var(--display-dim)] opacity-50'}>|</span>
              )}
              {exactRadical && (
                <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                  <span className={`text-[10px] uppercase tracking-wider font-sans ${isNordic ? 'text-[#475569]' : 'text-[var(--display-dim)]'}`}>
                    Radical:
                  </span>
                  <span className="font-bold">{exactRadical.radical}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const toCopy = exactFraction ? exactFraction.vulgar : exactRadical!.radical;
                  navigator.clipboard.writeText(toCopy);
                  toast.success(`Copied "${toCopy}" to clipboard`);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-sans font-medium transition-colors cursor-pointer border ${
                  isNordic
                    ? 'bg-[#CBD5E1]/60 hover:bg-[#CBD5E1] border-[#94A3B8]/40 text-[#0F172A]'
                    : 'bg-white/10 hover:bg-white/20 border-white/10 text-[var(--display-text)]'
                }`}
                title="Copy exact representation"
              >
                Copy
              </button>
              {onInsertExact && (
                <button
                  type="button"
                  onClick={() => {
                    const toInsert = exactFraction ? exactFraction.vulgar : exactRadical!.radical;
                    onInsertExact(toInsert);
                    toast.success(`Inserted "${toInsert}" into calculator`);
                  }}
                  className="px-2 py-0.5 rounded text-[10px] font-sans font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-colors cursor-pointer shadow-xs"
                  title="Insert into equation"
                >
                  Insert
                </button>
              )}
            </div>
          </div>
        )}

        {/* Dedicated Running Equation Bar (Bottom Position - default) */}
        {settings.showEquationBar !== false && settings.equationBarPosition !== 'top' && (
          <div className={`mt-1 min-h-[32px] sm:min-h-[36px] px-2.5 py-1 rounded-lg border flex items-center justify-between select-text transition-all ${
            isNordic
              ? 'border-[#CBD5E1] bg-[#E2E8F0]/80 text-[#0F172A] shadow-xs'
              : 'border-white/10 bg-white/[0.07] text-[var(--display-text)] shadow-xs'
          }`}>
            <span
              style={{ fontSize: `${getEquationLabelFontSizePx(settings.displayFontScale ?? 1.0)}px` }}
              className={`font-mono font-bold uppercase tracking-wider shrink-0 flex items-center select-none ${
                isNordic
                  ? 'text-[#475569]'
                  : 'text-[var(--display-dim)]'
              }`}
            >
              Equation
            </span>
            <span
              style={{ fontSize: scaledFont(getEquationFontSizePx(settings.displayFontScale ?? 1.0)) }}
              className={`font-mono font-medium overflow-x-auto whitespace-nowrap scrollbar-none ml-2 text-right flex-1 ${
                isNordic ? 'text-[#0F172A]' : 'text-[var(--display-text)]'
              }`}
            >
              {runningEquation || expression || (display !== '0' ? display : '0')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
