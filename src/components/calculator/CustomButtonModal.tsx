import React, { useState, useEffect } from 'react';
import {
  Cog,
  Check,
  RotateCcw,
  Percent,
  Calculator,
  Binary,
  ArrowRightLeft,
  FunctionSquare,
  Keyboard,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { CustomActionType, CustomButtonConfig, ProgrammableKeyId, HotkeyModifier, SavedFormula } from '@/types/calculator';
import { DEFAULT_KEY_HOTKEYS } from '@/types/calculator';
import { toast } from 'sonner';
import { evalFormula, previewKey } from '@/lib/customFormula';

interface CustomButtonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: CustomButtonConfig;
  onSave: (config: CustomButtonConfig) => void;
  keyId?: ProgrammableKeyId;
  savedFormulas?: SavedFormula[];
  onSavedFormulasChange?: (list: SavedFormula[]) => void;
}

const DEFAULT_KEY_INFO: Record<ProgrammableKeyId, { name: string; defaultLabel: string; defaultAction: CustomActionType; defaultValue: string }> = {
  custom: { name: 'Custom Programmable (M)', defaultLabel: 'Tax +8%', defaultAction: 'tax', defaultValue: '8' },
  reciprocal: { name: 'Reciprocal Key (1/x)', defaultLabel: '1/x', defaultAction: 'default_unary', defaultValue: '1/x' },
  sqr: { name: 'Square Key (x²)', defaultLabel: 'x²', defaultAction: 'default_unary', defaultValue: 'sqr' },
  sqrt: { name: 'Square Root Key (√x)', defaultLabel: '√', defaultAction: 'default_unary', defaultValue: '√x' },
};

interface ActionGroupDefinition {
  type: CustomActionType;
  title: string;
  badge: string;
  desc: string;
  icon: React.ElementType;
  valueLabel: string;
  valuePlaceholder: string;
  presets: { name: string; label: string; value: string }[];
}

export const CustomButtonModal: React.FC<CustomButtonModalProps> = ({
  open,
  onOpenChange,
  config,
  onSave,
  keyId = 'custom',
  savedFormulas = [],
  onSavedFormulasChange,
}) => {
  const [label, setLabel] = useState(config.label);
  const [actionType, setActionType] = useState<CustomActionType>(config.actionType);
  const [value, setValue] = useState(config.value);

  const keyMeta = DEFAULT_KEY_INFO[keyId] || DEFAULT_KEY_INFO.custom;
  const defaultHotkey = DEFAULT_KEY_HOTKEYS[keyId] || { enabled: true, modifier: 'Alt', key: 'K' };

  const [hotkeyEnabled, setHotkeyEnabled] = useState<boolean>(config.hotkey?.enabled ?? defaultHotkey.enabled);
  const [hotkeyModifier, setHotkeyModifier] = useState<HotkeyModifier>(config.hotkey?.modifier ?? defaultHotkey.modifier);
  const [hotkeyKey, setHotkeyKey] = useState<string>(config.hotkey?.key ?? defaultHotkey.key);
  const [isRecordingKey, setIsRecordingKey] = useState<boolean>(false);
  const [testX, setTestX] = useState('1200');
  const formulaRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLabel(config.label);
    setActionType(config.actionType);
    setValue(config.value);
    const def = DEFAULT_KEY_HOTKEYS[keyId] || { enabled: true, modifier: 'Alt', key: 'K' };
    setHotkeyEnabled(config.hotkey?.enabled ?? def.enabled);
    setHotkeyModifier(config.hotkey?.modifier ?? def.modifier);
    setHotkeyKey(config.hotkey?.key ?? def.key);
    setIsRecordingKey(false);
  }, [config, keyId, open]);

  // Listener when user is capturing a keypress
  useEffect(() => {
    if (!isRecordingKey) return;

    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      // Ignore bare modifier presses
      if (['Alt', 'Control', 'Shift', 'Meta'].includes(e.key)) {
        return;
      }
      const rawKey = e.key.toUpperCase();
      setHotkeyKey(rawKey);
      setIsRecordingKey(false);
      toast.success(`Key captured: ${rawKey}`);
    };

    window.addEventListener('keydown', handleCapture, { capture: true });
    return () => window.removeEventListener('keydown', handleCapture, { capture: true });
  }, [isRecordingKey]);

  const ACTION_GROUPS: ActionGroupDefinition[] = [
    ...(keyId !== 'custom'
      ? [
          {
            type: 'default_unary' as CustomActionType,
            title: 'Original',
            badge: 'Original',
            desc: `Puts back the key's normal ${keyMeta.defaultLabel} function`,
            icon: Calculator,
            valueLabel: 'Function ID',
            valuePlaceholder: keyMeta.defaultValue,
            presets: [{ name: `Default (${keyMeta.defaultLabel})`, label: keyMeta.defaultLabel, value: keyMeta.defaultValue }],
          },
        ]
      : []),
    {
      type: 'formula',
      title: 'Formula f(x)',
      badge: 'f(x)',
      desc: 'Your own math, where x is the number on the display',
      icon: FunctionSquare,
      valueLabel: 'Formula',
      valuePlaceholder: 'x * 245 / 365',
      presets: [
        { name: 'Pro-rata (days left ÷ 365)', label: 'Pro-rata', value: 'x * 245 / 365' },
        { name: 'Short-rate (90%)', label: 'Short-rate', value: 'x * 90%' },
        { name: 'Commission (15%)', label: 'Comm 15%', value: 'x * 15%' },
        { name: 'Monthly (÷ 12)', label: 'Monthly', value: 'x / 12' },
        { name: 'Quarterly (÷ 4)', label: 'Quarterly', value: 'x / 4' },
        { name: 'Add policy fee ($25)', label: '+Fee', value: 'x + 25' },
        { name: '°F → °C', label: '°F→°C', value: '(x - 32) * 5 / 9' },
      ],
    },
    {
      type: 'tax',
      title: 'Add tax',
      badge: '+%',
      desc: 'Adds a percentage to the number ($100 + 8% = $108)',
      icon: Percent,
      valueLabel: 'Tax Rate (%)',
      valuePlaceholder: '8.25',
      presets: [
        { name: '+8% Tax', label: 'Tax +8%', value: '8' },
        { name: '+10% VAT', label: 'VAT 10%', value: '10' },
        { name: '+13% HST', label: 'HST 13%', value: '13' },
        { name: '+20% VAT', label: 'VAT 20%', value: '20' },
      ],
    },
    {
      type: 'tip',
      title: 'Add tip',
      badge: 'Tip',
      desc: 'Adds a tip percentage to the number',
      icon: Percent,
      valueLabel: 'Tip Rate (%)',
      valuePlaceholder: '18',
      presets: [
        { name: '+15% Tip', label: 'Tip 15%', value: '15' },
        { name: '+18% Tip', label: 'Tip 18%', value: '18' },
        { name: '+20% Tip', label: 'Tip 20%', value: '20' },
        { name: '+25% Tip', label: 'Tip 25%', value: '25' },
      ],
    },
    {
      type: 'multiplier',
      title: 'Multiply by',
      badge: '×Factor',
      desc: 'Multiplies the number by a fixed factor (miles to km, etc.)',
      icon: ArrowRightLeft,
      valueLabel: 'Multiplication Factor',
      valuePlaceholder: '1.60934',
      presets: [
        { name: 'Miles → Km (×1.609)', label: 'mi→km', value: '1.60934' },
        { name: 'Km → Miles (×0.621)', label: 'km→mi', value: '0.62137' },
        { name: 'Inch → Cm (×2.54)', label: 'in→cm', value: '2.54' },
        { name: 'Lbs → Kg (×0.4536)', label: 'lbs→kg', value: '0.453592' },
      ],
    },
    {
      type: 'doubleZero',
      title: 'Type zeros',
      badge: '00',
      desc: 'Types 00 or 000 for fast money entry',
      icon: Binary,
      valueLabel: 'Appended Digits',
      valuePlaceholder: '00',
      presets: [
        { name: 'Double Zero "00"', label: '00', value: '00' },
        { name: 'Triple Zero "000"', label: '000', value: '000' },
      ],
    },
    {
      type: 'constant',
      title: 'Constant',
      badge: 'Const',
      desc: 'Enters a fixed number',
      icon: Calculator,
      valueLabel: 'Constant Numeric Value',
      valuePlaceholder: '3.14159265',
      presets: [
        { name: 'Golden Ratio φ (1.618)', label: 'φ', value: '1.6180339887' },
        { name: 'Speed of Light c (2.998e8)', label: 'c', value: '299792458' },
        { name: 'Euler Number e (2.718)', label: 'e', value: '2.718281828' },
      ],
    },
  ];

  const currentGroup = ACTION_GROUPS.find((g) => g.type === actionType) || ACTION_GROUPS[0];

  const handleSelectAction = (group: ActionGroupDefinition) => {
    setActionType(group.type);
    if (group.presets.length > 0) {
      const firstPreset = group.presets[0];
      setLabel(firstPreset.label);
      setValue(firstPreset.value);
    }
  };

  const handleApplyPreset = (preset: { name: string; label: string; value: string }, groupType: CustomActionType) => {
    setActionType(groupType);
    setLabel(preset.label);
    setValue(preset.value);
    toast.info(`Preset applied: ${preset.name}`);
  };

  const handleResetToDefault = () => {
    setLabel(keyMeta.defaultLabel);
    setActionType(keyMeta.defaultAction);
    setValue(keyMeta.defaultValue);
    const def = DEFAULT_KEY_HOTKEYS[keyId] || { enabled: true, modifier: 'Alt', key: 'K' };
    setHotkeyEnabled(def.enabled);
    setHotkeyModifier(def.modifier);
    setHotkeyKey(def.key);
    const hotkeyDesc = def.modifier === 'None' ? def.key : `${def.modifier}+${def.key}`;
    toast.info(`Reset to default: ${keyMeta.defaultLabel} (${hotkeyDesc})`);
  };

  const handleResetHotkeyOnly = () => {
    const def = DEFAULT_KEY_HOTKEYS[keyId] || { enabled: true, modifier: 'Alt', key: 'K' };
    setHotkeyEnabled(true);
    setHotkeyModifier(def.modifier);
    setHotkeyKey(def.key);
    const hotkeyDesc = def.modifier === 'None' ? def.key : `${def.modifier}+${def.key}`;
    toast.info(`Hotkey reset to default: ${hotkeyDesc}`);
  };

  const handleSave = () => {
    if (!label.trim()) {
      toast.error('Button label cannot be empty');
      return;
    }
    const cleanKey = hotkeyKey.trim().toUpperCase() || defaultHotkey.key;
    const hotkeyDesc = hotkeyEnabled
      ? (hotkeyModifier === 'None' ? cleanKey : `${hotkeyModifier}+${cleanKey}`)
      : 'Off';
    onSave({
      label: label.trim(),
      actionType,
      value: value.trim(),
      hotkey: {
        enabled: hotkeyEnabled,
        modifier: hotkeyModifier,
        key: cleanKey,
      },
    });
    toast.success('Key programmed successfully', {
      description: `"${keyMeta.name}" assigned to [${label}] with hotkey ${hotkeyDesc}`,
    });
    onOpenChange(false);
  };

  // Live "Try it" result for keys that use the display value.
  let tryResult: { ok: true; text: string } | { ok: false; text: string } | null = null;
  if (['tax', 'tip', 'multiplier', 'formula'].includes(actionType)) {
    try {
      const out = previewKey(actionType, value, Number(testX) || 0);
      if (out !== null) tryResult = { ok: true, text: out.toLocaleString(undefined, { maximumFractionDigits: 6 }) };
    } catch (e) {
      tryResult = { ok: false, text: e instanceof Error ? e.message : 'Formula error' };
    }
  }

  // Formula builder: insert a token at the cursor.
  const insertToken = (tok: string) => {
    const el = formulaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const next = value.slice(0, start) + tok + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + tok.length;
      el?.setSelectionRange(pos, pos);
    });
  };
  const TOKENS: [string, string][] = [
    ['x', 'x'], ['+', ' + '], ['−', ' - '], ['×', ' * '], ['÷', ' / '], ['(', '('], [')', ')'], ['%', '%'], ['^', '^'], ['√', '√('],
  ];
  const fieldClass =
    'w-full px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono';
  const sectionTitle = 'text-[10px] font-bold uppercase tracking-wider text-muted-foreground';
  const hotkeyText = hotkeyEnabled ? (hotkeyModifier === 'None' ? hotkeyKey || defaultHotkey.key : `${hotkeyModifier}+${hotkeyKey || defaultHotkey.key}`) : 'Off';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="z-[60] max-w-[calc(100%-2rem)] md:max-w-2xl max-h-[90vh] p-0 flex flex-col overflow-hidden">
        <DialogHeader className="px-4 md:px-5 py-3 border-b border-border/40 shrink-0">
          <div className="flex items-center justify-between gap-2 pr-6">
            <div className="flex items-center gap-2 min-w-0">
              <Cog className="w-5 h-5 text-primary shrink-0" />
              <DialogTitle className="text-base font-bold truncate">Program Key: {keyMeta.name}</DialogTitle>
            </div>
            {keyId !== 'custom' && (
              <button
                type="button"
                onClick={handleResetToDefault}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground px-2 py-1 rounded-md border border-border/50 hover:bg-muted cursor-pointer transition-colors shrink-0"
                title="Reset key to original function"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
          <DialogDescription className="text-xs text-muted-foreground">Pick what the key does on the left, then set it up on the right.</DialogDescription>
        </DialogHeader>

        <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[11rem_1fr]">
          {/* Left: key types */}
          <div className="border-b sm:border-b-0 sm:border-r border-border/40 p-2 flex sm:flex-col flex-wrap gap-1 sm:overflow-y-auto">
            {ACTION_GROUPS.map((group) => {
              const on = actionType === group.type;
              const Icon = group.icon;
              return (
                <button
                  key={group.type}
                  type="button"
                  onClick={() => handleSelectAction(group)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs font-semibold cursor-pointer transition-colors ${
                    on ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{group.title}</span>
                </button>
              );
            })}
          </div>

          {/* Right: settings for the chosen type */}
          <div className="overflow-y-auto p-4 space-y-4">
            <div>
              <div className="text-sm font-bold text-foreground">{currentGroup.title}</div>
              <p className="text-[11px] text-muted-foreground">{currentGroup.desc}</p>
            </div>

            {currentGroup.presets.length > 0 && (
              <div className="space-y-1.5">
                <div className={sectionTitle}>Presets</div>
                <div className="flex flex-wrap gap-1">
                  {currentGroup.presets.map((preset) => {
                    const on = label === preset.label && value === preset.value;
                    return (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleApplyPreset(preset, currentGroup.type)}
                        className={`px-2 py-0.5 text-[11px] rounded-md border cursor-pointer transition-colors ${
                          on ? 'bg-primary text-primary-foreground border-primary font-semibold' : 'bg-background hover:bg-muted border-border/60 text-foreground/80 hover:text-foreground'
                        }`}
                      >
                        {preset.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-[9rem_1fr] gap-3">
              <div>
                <label className={`${sectionTitle} mb-1 block`}>Name on key</label>
                <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Pro-rata" maxLength={12} className={fieldClass} />
                <span className="text-[10px] text-muted-foreground mt-0.5 block">Also shown in History</span>
              </div>
              {actionType !== 'doubleZero' && actionType !== 'default_unary' && (
                <div>
                  <label className={`${sectionTitle} mb-1 block`}>{currentGroup.valueLabel}</label>
                  <input
                    ref={actionType === 'formula' ? formulaRef : undefined}
                    type="text"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder={currentGroup.valuePlaceholder}
                    className={fieldClass}
                  />
                  {actionType === 'formula' && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {TOKENS.map(([show, tok]) => (
                        <button
                          key={show}
                          type="button"
                          onClick={() => insertToken(tok)}
                          className="min-w-7 h-7 px-1.5 rounded-md border border-border/60 bg-muted/40 hover:bg-muted text-xs font-mono font-bold text-foreground cursor-pointer"
                          title={show === 'x' ? 'The number on the display' : show === '%' ? '15% means 0.15' : `Insert ${show}`}
                        >
                          {show}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Formula library */}
            {actionType === 'formula' && onSavedFormulasChange && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className={sectionTitle}>My formulas</div>
                  <button
                    type="button"
                    disabled={!label.trim() || !value.trim() || tryResult?.ok === false}
                    onClick={() => {
                      const entry = { name: label.trim(), formula: value.trim() };
                      onSavedFormulasChange([...savedFormulas.filter((f) => f.name !== entry.name), entry]);
                      toast.success(`Saved "${entry.name}" to My formulas`);
                    }}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
                  >
                    + Save this formula
                  </button>
                </div>
                {savedFormulas.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground">Save formulas here, then right-click the custom key to switch between them.</p>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {savedFormulas.map((f) => {
                      const on = label === f.name && value === f.formula;
                      return (
                        <span
                          key={f.name}
                          className={`inline-flex items-center rounded-md border text-[11px] ${on ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border/60 text-foreground'}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setLabel(f.name);
                              setValue(f.formula);
                            }}
                            className="pl-2 pr-1 py-0.5 font-semibold cursor-pointer"
                            title={f.formula}
                          >
                            {f.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSavedFormulasChange(savedFormulas.filter((x) => x.name !== f.name))}
                            className="px-1 py-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                            aria-label={`Remove ${f.name}`}
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Try it */}
            {tryResult && (
              <div className="rounded-lg border border-border/60 bg-muted/20 p-2.5 flex flex-wrap items-center gap-2">
                <span className={sectionTitle}>Try it</span>
                <span className="text-[11px] text-muted-foreground">if the display shows</span>
                <input
                  value={testX}
                  onChange={(e) => setTestX(e.target.value)}
                  inputMode="decimal"
                  className="w-24 px-2 py-0.5 text-xs rounded-md bg-background border border-border font-mono font-bold text-right focus:outline-none focus:ring-2 focus:ring-primary"
                  aria-label="Test number"
                />
                <span className="text-[11px] text-muted-foreground">the key gives</span>
                <span className={`font-mono font-bold text-sm ${tryResult.ok ? 'text-primary' : 'text-destructive'}`}>{tryResult.ok ? tryResult.text : `⚠ ${tryResult.text}`}</span>
              </div>
            )}

            {/* Hotkey */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={`${sectionTitle} flex items-center gap-1.5`}>
                  <Keyboard className="w-3.5 h-3.5" /> Shortcut
                </label>
                <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer">
                  <input type="checkbox" checked={hotkeyEnabled} onChange={(e) => setHotkeyEnabled(e.target.checked)} className="w-3.5 h-3.5 accent-primary" />
                  On
                </label>
              </div>
              {hotkeyEnabled && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {([
                    { id: 'None', label: 'None' },
                    { id: 'Alt', label: 'Alt' },
                    { id: 'Ctrl', label: 'Ctrl' },
                    { id: 'Shift', label: 'Shift' },
                  ] as { id: HotkeyModifier; label: string }[]).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setHotkeyModifier(item.id)}
                      className={`px-2 py-1 text-[11px] rounded-md border font-mono font-semibold cursor-pointer ${
                        hotkeyModifier === item.id ? 'bg-primary text-primary-foreground border-primary' : 'bg-background hover:bg-muted border-border/60 text-muted-foreground'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                  <span className="text-muted-foreground text-xs">+</span>
                  <input
                    type="text"
                    value={hotkeyKey}
                    onChange={(e) => setHotkeyKey(e.target.value.slice(-1).toUpperCase())}
                    placeholder={defaultHotkey.key}
                    maxLength={1}
                    aria-label="Shortcut key"
                    className="w-10 px-1 py-1 text-center font-mono font-bold text-xs rounded-md bg-background border border-border uppercase focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setIsRecordingKey(true)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer ${
                      isRecordingKey ? 'bg-primary text-primary-foreground border-primary animate-pulse' : 'bg-muted hover:bg-muted/80 text-foreground border-border/60'
                    }`}
                  >
                    {isRecordingKey ? 'Press a key…' : 'Capture'}
                  </button>
                  <button type="button" onClick={handleResetHotkeyOnly} className="text-[10px] text-primary hover:underline cursor-pointer ml-auto">
                    Default
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer: preview + save */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2.5 border-t border-border/40">
          <div className="flex items-center gap-2 min-w-0">
            <div className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-mono font-bold text-xs shadow-xs truncate max-w-[9rem]">{label || 'Custom'}</div>
            <span className="text-[11px] text-muted-foreground truncate">{hotkeyText}</span>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => onOpenChange(false)} className="px-3 py-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground text-xs font-medium cursor-pointer">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={actionType === 'formula' && tryResult?.ok === false}
              className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 cursor-pointer flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
              title={actionType === 'formula' && tryResult?.ok === false ? 'Fix the formula first' : undefined}
            >
              <Check className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
