// src/app/signup.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { MIN_PASSWORD_LENGTH, validateSignUp } from '../lib/signup';

/**
 * Create account screen, separate from Log in so new students aren't asked to fill in the
 * login form first. Reached from "Create an account" on the login screen.
 */
export default function SignUpScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const { signUp } = useAuth();

  /** Checks the form, creates the account, then opens Home. Errors show under the form. */
  async function createAccount() {
    const problem = validateSignUp({ email, password, confirm });
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signUp(email, password);
      router.replace('/');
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
          <Text style={styles.heading}>Create your account</Text>
          <Text style={styles.intro}>
            Swap clothes, books and electricals with other Maynooth students, and earn carbon points
            for every swap.
          </Text>

          {backendName === 'mock' && (
            <Text style={styles.demo} accessibilityRole="text">
              Demo mode: no real account is created; you’ll be signed in to the demo account.
            </Text>
          )}

          <Text style={styles.label}>Student email</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. a.student@mumail.ie"
            placeholderTextColor="#68766F"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            accessibilityLabel="Student email"
          />

          <Text style={styles.label}>Choose a password</Text>
          <TextInput
            style={styles.input}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            placeholderTextColor="#68766F"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            accessibilityLabel="Choose a password"
          />

          <Text style={styles.label}>Confirm password</Text>
          <TextInput
            style={styles.input}
            placeholder="Type the password again"
            placeholderTextColor="#68766F"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            accessibilityLabel="Confirm password"
          />

          {error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}

          <Pressable
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={createAccount}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Create account</Text>
            )}
          </Pressable>

          <Pressable
            style={styles.backButton}
            accessibilityRole="button"
            onPress={() => router.replace('/login')}
            disabled={busy}
          >
            <Text style={styles.backText}>Already have an account? Log in</Text>
          </Pressable>
        </View>

        <Text style={styles.footer}>For the Maynooth University student community.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Same look as the login screen, so the two feel like one flow.
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F0F7F2' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 64 },
  brand: { fontSize: 36, fontWeight: '800', color: '#174D38', textAlign: 'center' },
  tagline: { fontSize: 16, color: '#4C6557', textAlign: 'center', marginTop: 8, marginBottom: 32 },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 24,
  },
  heading: { fontSize: 26, fontWeight: '700', color: '#18392A', marginBottom: 8 },
  intro: { fontSize: 15, lineHeight: 21, color: '#4C6557', marginBottom: 24 },
  label: { fontSize: 15, fontWeight: '600', color: '#18392A', marginBottom: 8 },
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
  demo: {
    backgroundColor: '#FFF4D6',
    color: '#5C4400',
    fontSize: 13,
    lineHeight: 18,
    padding: 12,
    borderRadius: 12,
    marginBottom: 18,
  },
  error: { color: '#B3261E', fontSize: 14, marginBottom: 12 },
  primaryButton: {
    backgroundColor: '#21613F',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  pressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  backButton: { minHeight: 44, justifyContent: 'center', marginTop: 12 },
  backText: { color: '#21613F', fontSize: 15, fontWeight: '600', textAlign: 'center' },
  footer: { textAlign: 'center', color: '#4C6557', fontSize: 13, marginTop: 24 },
});
