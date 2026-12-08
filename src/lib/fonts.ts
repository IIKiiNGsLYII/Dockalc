import type { CalculatorFontStyle } from '@/types/calculator';

// Number fonts offered in Settings > Style. Each class is defined in index.css.
export const NUMBER_FONTS: { id: CalculatorFontStyle; name: string; fontClass: string }[] = [
  { id: 'montserrat', name: 'Modern Sans', fontClass: 'font-montserrat' },
  { id: 'mono', name: 'Tech Mono', fontClass: 'font-tech-mono' },
  { id: 'sans', name: 'Clean UI', fontClass: 'font-clean-sans' },
  { id: 'digital', name: 'Digital LCD', fontClass: 'font-digital' },
  { id: 'roboto-mono', name: 'Roboto Mono', fontClass: 'font-roboto-mono' },
  { id: 'orbitron', name: 'Sci-Fi', fontClass: 'font-orbitron' },
  { id: 'manrope', name: 'Manrope', fontClass: 'font-manrope' },
  { id: 'rubik', name: 'Rubik', fontClass: 'font-rubik' },
];

export const numberFontClass = (id?: CalculatorFontStyle) =>
  (NUMBER_FONTS.find((f) => f.id === id) ?? NUMBER_FONTS[0]).fontClass;
