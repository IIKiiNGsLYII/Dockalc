import React, { useState, useEffect } from 'react';
import {
  Keyboard,
  Sliders,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import { THEMES } from '@/lib/themes';
import type { CalculatorTheme } from '@/types/calculator';
import {
  DEFAULT_KEY_HOTKEYS,
  type ProgrammableKeyId,
  type ProgrammableKeysConfig,
  type HotkeyCombination,
  type HotkeyModifier,
} from '@/types/calculator';

interface ShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  programmableKeys?: ProgrammableKeysConfig;
  onUpdateProgrammableKeys?: (keys: ProgrammableKeysConfig) => void;
  theme?: CalculatorTheme;
  customThemeStyle?: React.CSSProperties;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  open,
  onOpenChange,
  programmableKeys,
  onUpdateProgrammableKeys,
  theme,
  customThemeStyle,
}) => {

  // Colors come from the active theme's shared tokens (see index.css), so every theme matches.
  const themeClasses = {
    dialog: 'bg-popover text-popover-foreground border-border shadow-2xl',
    header: 'border-border/40',
    card: 'bg-card border-border text-card-foreground shadow-xs',
    banner: 'bg-primary/5 border-primary/40 text-foreground',
    kbd: 'bg-secondary text-foreground border-border shadow-xs font-mono font-bold',
    tabActive: 'bg-secondary text-foreground border-border shadow-xs font-bold',
    tabInactive: 'text-muted-foreground hover:text-foreground hover:bg-secondary',
    buttonPrimary: 'bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs',
    buttonSecondary: 'bg-secondary text-foreground border-border hover:bg-accent',
    headingText: 'text-foreground',
    mutedText: 'text-muted-foreground',
    accentText: 'text-primary',
  };
  const [activeTab, setActiveTab] = useState<'cheatsheet' | 'programmable'>('cheatsheet');

  // Programmable Key Rebinding state
  const [recordingKeyId, setRecordingKeyId] = useState<ProgrammableKeyId | null>(null);

  const shortcutGroups = [
    {
      title: 'General & Mode Switching',
      items: [
        { keys: ['Esc'], desc: 'All Clear (AC)' },
        { keys: ['Backspace'], desc: 'Delete last character (⌫)' },
        { keys: ['Enter', '='], desc: 'Calculate result' },
        { keys: ['Alt', '1'], desc: 'Switch to Standard Mode' },
        { keys: ['Alt', '2'], desc: 'Switch to Scientific Mode' },
        { keys: ['Alt', '3'], desc: 'Switch to Programmer Mode' },
        { keys: ['Alt', '4'], desc: 'Switch to Convert Mode' },
        { keys: ['Alt', 'P'], desc: 'Toggle Always-on-Top Pinned Window' },
        { keys: ['Ctrl', 'Alt', 'D'], desc: 'Show or hide Dockalc from any app' },
        { keys: ['Alt', 'W'], desc: 'Jump to your favorite window size' },
        { keys: ['?'], desc: 'Open Keyboard Shortcut Overlay' },
      ],
    },
    {
      title: 'Math & Scientific Operations',
      items: [
        { keys: ['0 - 9'], desc: 'Numeric input' },
        { keys: ['.', ','], desc: 'Decimal point' },
        { keys: ['+', '-', '*', '/'], desc: 'Basic arithmetic operators' },
        { keys: ['(', ')'], desc: 'Parentheses / grouping' },
        { keys: ['%'], desc: 'Percentage / Programmer Modulo' },
        { keys: ['^'], desc: 'Power (xʸ)' },
        { keys: ['s'], desc: 'Sine (sin)' },
        { keys: ['c'], desc: 'Cosine (cos)' },
        { keys: ['t'], desc: 'Tangent (tan)' },
        { keys: ['l'], desc: 'Natural logarithm (ln)' },
        { keys: ['g'], desc: 'Common logarithm (log10)' },
        { keys: ['p'], desc: 'Insert Pi (π)' },
        { keys: ['e'], desc: 'Insert Euler’s number (e)' },
        { keys: ['r'], desc: 'Square root (√x)' },
        { keys: ['!'], desc: 'Factorial (n!)' },
        { keys: ['n'], desc: 'Negate sign (±)' },
      ],
    },
    {
      title: 'Programmer Hex & Bitwise Keys',
      items: [
        { keys: ['A - F'], desc: 'Hexadecimal digits (in HEX base)' },
        { keys: ['Click Bit'], desc: 'Flip single bit (0-63) in bitboard' },
        { keys: ['Lsh / Rsh'], desc: 'Bitwise left and right shift' },
        { keys: ['AND/OR/XOR'], desc: 'Bitwise logic operations' },
        { keys: ['NOT / ~'], desc: 'Bitwise complement' },
      ],
    },
    {
      title: 'Active Programmable Hotkeys',
      items: [
        {
          keys: [
            programmableKeys?.reciprocal?.hotkey?.modifier !== 'None'
              ? programmableKeys?.reciprocal?.hotkey?.modifier || 'Alt'
              : '',
            programmableKeys?.reciprocal?.hotkey?.key || 'R',
          ].filter(Boolean),
          desc: '1/x (Reciprocal) - Configurable in Hotkey Manager',
        },
        {
          keys: [
            programmableKeys?.sqr?.hotkey?.modifier !== 'None'
              ? programmableKeys?.sqr?.hotkey?.modifier || 'Alt'
              : '',
            programmableKeys?.sqr?.hotkey?.key || 'S',
          ].filter(Boolean),
          desc: 'x² (Square) - Configurable in Hotkey Manager',
        },
        {
          keys: [
            programmableKeys?.sqrt?.hotkey?.modifier !== 'None'
              ? programmableKeys?.sqrt?.hotkey?.modifier || 'Alt'
              : '',
            programmableKeys?.sqrt?.hotkey?.key || 'Q',
          ].filter(Boolean),
          desc: '√x (Square Root) - Configurable in Hotkey Manager',
        },
        {
          keys: [
            programmableKeys?.custom?.hotkey?.modifier !== 'None'
              ? programmableKeys?.custom?.hotkey?.modifier || 'Alt'
              : '',
            programmableKeys?.custom?.hotkey?.key || 'K',
          ].filter(Boolean),
          desc: 'Custom Key (M) - Configurable in Hotkey Manager',
        },
      ],
    },
    {
      title: 'Memory Stack & History',
      items: [
        { keys: ['Ctrl', 'M'], desc: 'Memory Store (MS)' },
        { keys: ['Ctrl', 'R'], desc: 'Memory Recall (MR)' },
        { keys: ['Ctrl', 'L'], desc: 'Memory Clear (MC)' },
        { keys: ['Ctrl', 'P'], desc: 'Memory Add (M+)' },
        { keys: ['Ctrl', 'Q'], desc: 'Memory Subtract (M-)' },
        { keys: ['Ctrl', 'Shift', 'M'], desc: 'Open Memory Registers Panel' },
        { keys: ['Ctrl', 'H'], desc: 'Toggle Calculation History Panel' },
      ],
    },
  ];

  // Listen for keypress when rebinding
  useEffect(() => {
    if (!recordingKeyId) return;

    const handleKeydown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setRecordingKeyId(null);
        toast.info('Rebinding cancelled');
        return;
      }

      // Ignore pure modifier presses
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) {
        return;
      }

      let modifier: HotkeyModifier = 'None';
      if (e.altKey) modifier = 'Alt';
      else if (e.ctrlKey) modifier = 'Ctrl';
      else if (e.shiftKey) modifier = 'Shift';
      else if (e.metaKey) modifier = 'Meta';

      const pressedKey = e.key.toUpperCase();

      // Check conflict across other programmable keys
      if (programmableKeys) {
        for (const [id, cfg] of Object.entries(programmableKeys) as [ProgrammableKeyId, typeof programmableKeys[ProgrammableKeyId]][]) {
          if (id !== recordingKeyId && cfg?.hotkey) {
            const sameMod = (cfg.hotkey.modifier || 'Alt') === modifier;
            const sameKey = (cfg.hotkey.key || '').toUpperCase() === pressedKey;
            if (sameMod && sameKey) {
              toast.warning(`Conflict: "${modifier !== 'None' ? `${modifier}+` : ''}${pressedKey}" is already assigned to another key.`);
            }
          }
        }
      }

      if (onUpdateProgrammableKeys && programmableKeys) {
        const updated = {
          ...programmableKeys,
          [recordingKeyId]: {
            ...programmableKeys[recordingKeyId],
            hotkey: {
              enabled: true,
              modifier,
              key: pressedKey,
            },
          },
        };
        onUpdateProgrammableKeys(updated);
        toast.success(
          `Bound ${recordingKeyId} to: ${modifier !== 'None' ? `${modifier} + ` : ''}${pressedKey}`
        );
      }

      setRecordingKeyId(null);
    };

    window.addEventListener('keydown', handleKeydown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeydown, { capture: true });
    };
  }, [recordingKeyId, programmableKeys, onUpdateProgrammableKeys]);

  const handleResetToDefaults = () => {
    if (onUpdateProgrammableKeys && programmableKeys) {
      const resetKeys: ProgrammableKeysConfig = {
        custom: {
          ...(programmableKeys.custom || { label: 'Tax +8%', actionType: 'tax', value: '8' }),
          hotkey: DEFAULT_KEY_HOTKEYS.custom,
        },
        reciprocal: {
          ...(programmableKeys.reciprocal || { label: '1/x', actionType: 'default_unary', value: '1/x' }),
          hotkey: DEFAULT_KEY_HOTKEYS.reciprocal,
        },
        sqr: {
          ...(programmableKeys.sqr || { label: 'x²', actionType: 'default_unary', value: 'sqr' }),
          hotkey: DEFAULT_KEY_HOTKEYS.sqr,
        },
        sqrt: {
          ...(programmableKeys.sqrt || { label: '√', actionType: 'default_unary', value: '√x' }),
          hotkey: DEFAULT_KEY_HOTKEYS.sqrt,
        },
      };
      onUpdateProgrammableKeys(resetKeys);
      toast.success('Reset all programmable hotkeys to default factory bindings');
    }
  };

  const programmableItems: { id: ProgrammableKeyId; name: string; defaultHotkey: string }[] = [
    { id: 'reciprocal', name: '1/x Key (Reciprocal)', defaultHotkey: 'Alt + R' },
    { id: 'sqr', name: 'x² Key (Square)', defaultHotkey: 'Alt + S' },
    { id: 'sqrt', name: '√x Key (Square Root)', defaultHotkey: 'Alt + Q' },
    { id: 'custom', name: 'Custom Key (M)', defaultHotkey: 'Alt + K' },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[85vh] overflow-y-auto p-0 ${themeClasses.dialog}`}
        style={customThemeStyle}
      >
        <DialogHeader className={`p-4 md:p-6 pb-2 border-b ${themeClasses.header}`}>
          <div className="flex items-center gap-2">
            <Keyboard className={`w-5 h-5 ${themeClasses.accentText}`} />
            <DialogTitle className={`text-lg md:text-xl font-bold ${themeClasses.headingText}`}>
              Keyboard Shortcut Overlay & Programmable Manager
            </DialogTitle>
          </div>
          <DialogDescription className={`text-xs ${themeClasses.mutedText}`}>
            View full calculator shortcuts and customize programmable key bindings.
          </DialogDescription>
        </DialogHeader>

        {/* Tab Switcher */}
        <div className={`px-4 md:px-6 pt-3 flex items-center gap-2 border-b pb-2 ${themeClasses.header}`}>
          <button
            type="button"
            onClick={() => setActiveTab('cheatsheet')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'cheatsheet'
                ? themeClasses.tabActive
                : themeClasses.tabInactive
            }`}
          >
            Shortcut Cheatsheet
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('programmable')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
              activeTab === 'programmable'
                ? themeClasses.tabActive
                : themeClasses.tabInactive
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Programmable Hotkeys</span>
          </button>
        </div>

        <div className="p-4 md:p-6 space-y-6">
          {activeTab === 'programmable' ? (
            <div className="space-y-4">
              <div className={`p-3.5 rounded-xl border space-y-2 ${themeClasses.banner}`}>
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold flex items-center gap-1.5 ${themeClasses.headingText}`}>
                    <Sparkles className={`w-4 h-4 ${themeClasses.accentText}`} />
                    Custom Programmable Hotkey Remapping
                  </span>
                  <button
                    type="button"
                    onClick={handleResetToDefaults}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors flex items-center gap-1 cursor-pointer border ${themeClasses.buttonSecondary}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset to Defaults
                  </button>
                </div>
                <p className={`text-xs leading-relaxed ${themeClasses.mutedText}`}>
                  Click <strong>Rebind</strong> and press any physical key combination (single key like <kbd className={`px-1 py-0.5 rounded border text-[10px] ${themeClasses.kbd}`}>X</kbd> or with <kbd className={`px-1 py-0.5 rounded border text-[10px] ${themeClasses.kbd}`}>Alt</kbd>, <kbd className={`px-1 py-0.5 rounded border text-[10px] ${themeClasses.kbd}`}>Ctrl</kbd>, <kbd className={`px-1 py-0.5 rounded border text-[10px] ${themeClasses.kbd}`}>Shift</kbd>). Press <kbd className={`px-1 py-0.5 rounded border text-[10px] ${themeClasses.kbd}`}>Esc</kbd> to cancel.
                </p>
              </div>

              {recordingKeyId && (
                <div className="p-3 rounded-lg border-2 border-dashed border-amber-500 bg-amber-500/10 animate-pulse text-center">
                  <p className="text-xs font-bold text-amber-500">
                    Listening for keystroke... Press any key on your keyboard to assign to {recordingKeyId} (or Esc to cancel)
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                {programmableItems.map((item) => {
                  const cfg = programmableKeys?.[item.id];
                  const hk = cfg?.hotkey || DEFAULT_KEY_HOTKEYS[item.id];
                  const isRecording = recordingKeyId === item.id;
                  const modifierLabel = hk.modifier !== 'None' ? `${hk.modifier} + ` : '';
                  const keyStr = `${modifierLabel}${hk.key}`;

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 shadow-xs ${themeClasses.card}`}
                    >
                      <div className="space-y-0.5">
                        <h5 className={`text-xs font-bold ${themeClasses.headingText}`}>{item.name}</h5>
                        <p className={`text-[11px] ${themeClasses.mutedText}`}>
                          Default: <span className="font-mono">{item.defaultHotkey}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className={`px-2.5 py-1 rounded border font-mono font-bold text-xs ${themeClasses.kbd}`}>
                          {isRecording ? 'Listening...' : keyStr}
                        </div>

                        <button
                          type="button"
                          onClick={() => setRecordingKeyId(item.id)}
                          disabled={isRecording}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            isRecording
                              ? 'bg-amber-500 text-white'
                              : themeClasses.buttonPrimary
                          }`}
                        >
                          {isRecording ? 'Press Key...' : 'Rebind'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h4 className={`font-semibold text-sm flex items-center gap-2 ${themeClasses.headingText}`}>
                <Keyboard className={`w-4 h-4 ${themeClasses.accentText}`} />
                Full Keyboard Shortcuts Cheatsheet
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {shortcutGroups.map((group) => (
                    <div
                      key={group.title}
                      className={`p-3.5 rounded-xl border space-y-2.5 ${themeClasses.card}`}
                    >
                      <h5 className={`font-semibold text-xs uppercase tracking-wider ${themeClasses.accentText}`}>
                        {group.title}
                      </h5>
                      <div className="space-y-1.5">
                        {group.items.map((item, idx) => (
                          <div
                            key={idx}
                            className={`flex items-center justify-between text-xs py-1 border-b last:border-0 ${themeClasses.header}`}
                          >
                            <span className={`text-[11px] ${themeClasses.mutedText}`}>{item.desc}</span>
                            <div className="flex items-center gap-1">
                              {item.keys.map((k, kIdx) => (
                                <kbd
                                  key={kIdx}
                                  className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded border shadow-xs ${themeClasses.kbd}`}
                                >
                                  {k}
                                </kbd>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
