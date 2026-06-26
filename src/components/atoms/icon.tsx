import type { LucideIcon, LucideProps } from 'lucide-react-native';

import { useTheme } from '@/hooks/use-theme';
import type { ThemeColor } from '@/theme';

export type IconProps = Omit<LucideProps, 'color'> & {
  /** A Lucide glyph, e.g. `Wallet` from 'lucide-react-native'. */
  icon: LucideIcon;
  /** Theme token for stroke color. Ignored when `color` is set. Defaults to `text`. */
  themeColor?: ThemeColor;
  /** Explicit color override (wins over `themeColor`). */
  color?: string;
};

/**
 * Theme-aware wrapper around Lucide icons. Centralizes default size/stroke and
 * ties color to the app theme — swap icon packs by editing this one file.
 */
export function Icon({
  icon: Glyph,
  themeColor,
  color,
  size = 24,
  strokeWidth = 2,
  ...rest
}: IconProps) {
  const theme = useTheme();
  return (
    <Glyph
      color={color ?? theme[themeColor ?? 'text']}
      size={size}
      strokeWidth={strokeWidth}
      {...rest}
    />
  );
}
