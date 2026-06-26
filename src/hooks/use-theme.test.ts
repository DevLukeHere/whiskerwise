import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@/hooks/use-color-scheme', () => ({ useColorScheme: jest.fn() }));

import { renderHook } from '@testing-library/react-native';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { Colors } from '@/theme';

import { useTheme } from './use-theme';

const mockUseColorScheme = jest.mocked(useColorScheme);

describe('useTheme', () => {
  it('returns dark colors in dark mode', () => {
    mockUseColorScheme.mockReturnValue('dark');
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe(Colors.dark);
  });

  it('returns light colors in light mode', () => {
    mockUseColorScheme.mockReturnValue('light');
    const { result } = renderHook(() => useTheme());
    expect(result.current).toBe(Colors.light);
  });
});
