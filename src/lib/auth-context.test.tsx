import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockGetSession = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockOnAuthStateChange = jest.fn<(...a: unknown[]) => unknown>();
const mockUnsubscribe = jest.fn();

jest.mock('./supabase', () => ({
  supabase: {
    auth: {
      getSession: (...a: unknown[]) => mockGetSession(...a),
      onAuthStateChange: (...a: unknown[]) => mockOnAuthStateChange(...a),
    },
  },
}));

import { renderHook, waitFor } from '@testing-library/react-native';

import { AuthProvider, useAuth } from './auth-context';

beforeEach(() => {
  jest.clearAllMocks();
  mockOnAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: mockUnsubscribe } },
  });
});

describe('useAuth', () => {
  it('exposes the session once the initial check resolves', async () => {
    const session = { user: { id: 'u1' } };
    mockGetSession.mockResolvedValue({ data: { session } });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.session).toEqual(session);
  });

  it('subscribes to auth changes and cleans up on unmount', async () => {
    mockGetSession.mockResolvedValue({ data: { session: null } });

    const { result, unmount } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockOnAuthStateChange).toHaveBeenCalled();
    unmount();
    expect(mockUnsubscribe).toHaveBeenCalled();
  });
});
