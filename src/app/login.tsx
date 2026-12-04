import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { backendName, useAuth } from '../api/auth';

/** Displays the student login form. */
export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { signIn, resetPassword } = useAuth();

  /** Logs in, then opens Home. Errors show under the form. */
  async function logIn() {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signIn(email, password);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  /** Emails a reset link to the address in the email box. Only needs the email, not the password. */
  async function forgotPassword() {
    if (!email.trim()) {
      setNotice(null);
      setError('Enter your student email above, then tap “Forgot password?” again.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await resetPassword(email);
      setNotice(
        `If there’s an account for ${email.trim()}, we’ve emailed it a link to reset the ` +
          'password. Check your junk folder if it isn’t in your inbox within a few minutes.',
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>MintedMU</Text>
        <Text style={styles.tagline}>Swap more. Waste less.</Text>

        <View style={styles.card}>
          <Text style={styles.heading}>Welcome back</Text>

          {backendName === 'mock' && (
            <Text style={styles.demo} accessibilityRole="text">
              Demo mode: there are no real accounts, so any email and password opens the demo
              account (@username123). To use Firebase, set EXPO_PUBLIC_BACKEND=firebase in
              .env.local and restart Expo with -c.
            </Text>
          )}

          <Text style={styles.label}>Student email</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your university email"
            placeholderTextColor="#68766F"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            accessibilityLabel="Student email"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#68766F"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            accessibilityLabel="Password"
          />

          <Pressable
            style={styles.forgotButton}
            accessibilityRole="button"
            onPress={forgotPassword}
            disabled={busy}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>

          {notice && (
            <Text style={styles.notice} accessibilityRole="alert">
              {notice}
            </Text>
          )}

          {error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}

          <Pressable
            style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={logIn}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Log in</Text>
            )}
          </Pressable>

          <View style={styles.divider}>
            <View style={styles.rule} />
            <Text style={styles.signupText}>New to MintedMU?</Text>
            <View style={styles.rule} />
          </View>

          <Pressable
            style={({ pressed }) => [styles.signupButton, pressed && styles.pressed]}
            accessibilityRole="button"
            // Carry over any email already typed, so they don't have to type it twice.
            onPress={() =>
              router.push(email.trim() ? { pathname: '/signup', params: { email } } : '/signup')
            }
            disabled={busy}
          >
            <Text style={styles.signupButtonText}>Create an account</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>For the Maynooth University student community.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#F0F7F2',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 64,
  },
  brand: {
    fontSize: 36,
    fontWeight: '800',
    color: '#174D38',
    textAlign: 'center',
  },
  tagline: {
    fontSize: 16,
    color: '#4C6557',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 24,
  },
  heading: {
    fontSize: 26,
    fontWeight: '700',
    color: '#18392A',
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#18392A',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#A9BCAF',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
    color: '#18392A',
    backgroundColor: '#FAFCFA',
    marginBottom: 18,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    marginTop: -10,
    marginBottom: 6,
  },
  forgotText: {
    color: '#21613F',
    fontSize: 14,
    fontWeight: '600',
  },
  notice: {
    backgroundColor: '#E3F1E8',
    color: '#174D38',
    fontSize: 14,
    lineHeight: 20,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  loginButton: {
    backgroundColor: '#21613F',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  demo: {
    backgroundColor: '#FFF4D6',
    color: '#5C4400',
    fontSize: 13,
    lineHeight: 18,
    padding: 12,
    borderRadius: 12,
    marginBottom: 18,
  },
  error: {
    color: '#B3261E',
    fontSize: 14,
    marginBottom: 12,
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 24,
    marginBottom: 16,
  },
  rule: {
    flex: 1,
    height: 1,
    backgroundColor: '#D5E0D8',
  },
  signupText: {
    color: '#596A60',
    fontSize: 14,
  },
  signupButton: {
    borderWidth: 2,
    borderColor: '#21613F',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  signupButtonText: {
    color: '#21613F',
    fontSize: 17,
    fontWeight: '700',
  },
  footer: {
    textAlign: 'center',
    color: '#4C6557',
    fontSize: 13,
    marginTop: 24,
  },
});
