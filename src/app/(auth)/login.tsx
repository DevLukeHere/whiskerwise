import * as AppleAuthentication from 'expo-apple-authentication';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/atoms/button';
import { TextField } from '@/components/atoms/text-field';
import { ThemedText } from '@/components/atoms/themed-text';
import { ThemedView } from '@/components/atoms/themed-view';
import { signInWithApple, signInWithEmail, signInWithGoogle, signUpWithEmail } from '@/lib/auth';
import { Spacing } from '@/theme';

export default function LoginScreen() {
  const scheme = useColorScheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [loading, setLoading] = useState(false);

  async function run(action: () => Promise<unknown>) {
    setLoading(true);
    try {
      await action();
      // success → onAuthStateChange flips the session and the root gate routes us in.
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const code = (error as { code?: string }).code;
      if (code === 'ERR_REQUEST_CANCELED' || /cancel/i.test(message)) return; // user backed out
      Alert.alert('Sign-in failed', message);
    } finally {
      setLoading(false);
    }
  }

  const submitEmail = () =>
    run(() =>
      mode === 'signin' ? signInWithEmail(email, password) : signUpWithEmail(email, password),
    );

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.form}
        >
          <ThemedText type="title" style={styles.title}>
            WhiskerWise
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.subtitle}>
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </ThemedText>

          <TextField
            placeholder="Email"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextField
            placeholder="Password"
            secureTextEntry
            autoCapitalize="none"
            value={password}
            onChangeText={setPassword}
          />
          <Button
            title={mode === 'signin' ? 'Sign in' : 'Sign up'}
            loading={loading}
            onPress={submitEmail}
          />

          <Pressable onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.toggle}>
              {mode === 'signin' ? 'No account? Sign up' : 'Have an account? Sign in'}
            </ThemedText>
          </Pressable>

          <ThemedText type="small" themeColor="textSecondary" style={styles.divider}>
            or continue with
          </ThemedText>

          {Platform.OS === 'ios' && (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={
                scheme === 'dark'
                  ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                  : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
              }
              cornerRadius={Spacing.three}
              style={styles.apple}
              onPress={() => run(signInWithApple)}
            />
          )}

          <Button
            title="Continue with Google"
            variant="secondary"
            onPress={() => run(signInWithGoogle)}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1, justifyContent: 'center' },
  form: { paddingHorizontal: Spacing.four, gap: Spacing.three },
  title: { textAlign: 'center' },
  subtitle: { textAlign: 'center', marginBottom: Spacing.two },
  toggle: { textAlign: 'center' },
  divider: { textAlign: 'center', marginVertical: Spacing.two },
  apple: { height: 48, width: '100%' },
});
