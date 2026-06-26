import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockSignUp = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockSignInWithPassword = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockSignInWithIdToken = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockSignOut = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockAppleSignInAsync = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockGoogleHasPlayServices = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockGoogleSignIn = jest.fn<(...a: unknown[]) => Promise<unknown>>();
const mockGoogleConfigure = jest.fn<(...a: unknown[]) => void>();

jest.mock('./supabase', () => ({
  supabase: {
    auth: {
      signUp: (...a: unknown[]) => mockSignUp(...a),
      signInWithPassword: (...a: unknown[]) => mockSignInWithPassword(...a),
      signInWithIdToken: (...a: unknown[]) => mockSignInWithIdToken(...a),
      signOut: (...a: unknown[]) => mockSignOut(...a),
    },
  },
}));

jest.mock('expo-apple-authentication', () => ({
  signInAsync: (...a: unknown[]) => mockAppleSignInAsync(...a),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));

jest.mock('expo-crypto', () => ({
  randomUUID: () => 'raw-nonce',
  digestStringAsync: jest.fn(async () => 'hashed-nonce'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: (...a: unknown[]) => mockGoogleConfigure(...a),
    hasPlayServices: (...a: unknown[]) => mockGoogleHasPlayServices(...a),
    signIn: (...a: unknown[]) => mockGoogleSignIn(...a),
  },
}));

import {
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
} from './auth';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('signInWithEmail', () => {
  it('returns data on success', async () => {
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '1' } }, error: null });
    const data = await signInWithEmail('a@b.com', 'pw');
    expect(mockSignInWithPassword).toHaveBeenCalledWith({ email: 'a@b.com', password: 'pw' });
    expect(data).toEqual({ user: { id: '1' } });
  });

  it('throws when supabase returns an error', async () => {
    mockSignInWithPassword.mockResolvedValue({ data: null, error: new Error('bad creds') });
    await expect(signInWithEmail('a@b.com', 'pw')).rejects.toThrow('bad creds');
  });
});

describe('signUpWithEmail', () => {
  it('forwards email + password to supabase', async () => {
    mockSignUp.mockResolvedValue({ data: {}, error: null });
    await signUpWithEmail('a@b.com', 'pw');
    expect(mockSignUp).toHaveBeenCalledWith({ email: 'a@b.com', password: 'pw' });
  });
});

describe('signInWithApple', () => {
  it('exchanges the Apple identity token (with raw nonce) for a session', async () => {
    mockAppleSignInAsync.mockResolvedValue({ identityToken: 'apple-tok' });
    mockSignInWithIdToken.mockResolvedValue({ data: { session: {} }, error: null });
    await signInWithApple();
    expect(mockSignInWithIdToken).toHaveBeenCalledWith({
      provider: 'apple',
      token: 'apple-tok',
      nonce: 'raw-nonce',
    });
  });

  it('throws when Apple returns no identity token', async () => {
    mockAppleSignInAsync.mockResolvedValue({ identityToken: null });
    await expect(signInWithApple()).rejects.toThrow(/identity token/i);
  });
});

describe('signInWithGoogle', () => {
  it('exchanges the Google id token for a session', async () => {
    mockGoogleHasPlayServices.mockResolvedValue(true);
    mockGoogleSignIn.mockResolvedValue({ type: 'success', data: { idToken: 'g-tok' } });
    mockSignInWithIdToken.mockResolvedValue({ data: { session: {} }, error: null });
    await signInWithGoogle();
    expect(mockSignInWithIdToken).toHaveBeenCalledWith({ provider: 'google', token: 'g-tok' });
  });

  it('throws when the user cancels', async () => {
    mockGoogleHasPlayServices.mockResolvedValue(true);
    mockGoogleSignIn.mockResolvedValue({ type: 'cancelled', data: null });
    await expect(signInWithGoogle()).rejects.toThrow(/cancel/i);
  });
});

describe('signOut', () => {
  it('calls supabase signOut', async () => {
    mockSignOut.mockResolvedValue({ error: null });
    await signOut();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });
});
