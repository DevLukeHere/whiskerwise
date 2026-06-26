import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';
import type { LucideIcon, LucideProps } from 'lucide-react-native';
import { Text } from 'react-native';

import { Icon } from './icon';

// A stand-in glyph so we test Icon's own logic (forwarding size/stroke/color)
// without pulling in the real Lucide/SVG runtime.
function FakeGlyph({ size, color, strokeWidth }: LucideProps) {
  return <Text>{`size=${size} stroke=${strokeWidth} color=${String(color)}`}</Text>;
}
const glyph = FakeGlyph as unknown as LucideIcon;

describe('Icon', () => {
  it('forwards default size/stroke and a theme color to the glyph', () => {
    render(<Icon icon={glyph} />);
    expect(screen.getByText(/size=24 stroke=2 color=#/)).toBeTruthy();
  });

  it('forwards explicit size, strokeWidth and color override', () => {
    render(<Icon icon={glyph} size={32} strokeWidth={3} color="#123456" />);
    expect(screen.getByText('size=32 stroke=3 color=#123456')).toBeTruthy();
  });
});
