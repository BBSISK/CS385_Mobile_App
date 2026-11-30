import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

/** Displays the student login form. */
export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert('Missing details', 'Please enter your email and password.');
      return;
    }

    Alert.alert('Interface ready', "Your team's login service still needs to be connected.");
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
            style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={handleLogin}
          >
            <Text style={styles.buttonText}>Log in</Text>
          </Pressable>

          <Text style={styles.signupText}>New to MintedMU?</Text>

          <Pressable
            style={styles.signupButton}
            accessibilityRole="button"
            onPress={() => Alert.alert('Create account', 'Registration is coming soon.')}
          >
            <Text style={styles.link}>Create an account</Text>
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
  loginButton: {
    backgroundColor: '#21613F',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  signupText: {
    textAlign: 'center',
    color: '#596A60',
    marginTop: 24,
  },
  signupButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  link: {
    color: '#21613F',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    textAlign: 'center',
    color: '#4C6557',
    fontSize: 13,
    marginTop: 24,
  },
});
