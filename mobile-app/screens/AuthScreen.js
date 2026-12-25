
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';

import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      Alert.alert('Required', 'Enter your email and password.');
      return;
    }

    if (!isLogin && !name.trim()) {
      Alert.alert('Required', 'Enter your full name.');
      return;
    }

    if (!isLogin && password.length < 6) {
      Alert.alert(
        'Invalid password',
        'Password must contain at least 6 characters.'
      );
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const result = await signInWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        const profile = await getDoc(
          doc(db, 'users', result.user.uid)
        );

        if (!profile.exists()) {
          await signOut(auth);
          Alert.alert(
            'Profile missing',
            'Your account profile is incomplete. Contact support.'
          );
          return;
        }
      } else {
        const result = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );

        try {
          await setDoc(doc(db, 'users', result.user.uid), {
            uid: result.user.uid,
            name: name.trim(),
            email: cleanEmail,
            role: role,
            // Only dealers need admin approval.
            status: role === 'dealer' ? 'pending' : 'active',
            createdAt: serverTimestamp(),
          });
        } catch (profileError) {
          try {
            await result.user.delete();
          } catch {
            await signOut(auth);
          }
          throw profileError;
        }

        Alert.alert(
          'Success',
          role === 'dealer'
            ? 'Registration successful. Awaiting admin approval.'
            : 'Customer registration successful.'
        );
      }
    } catch (error) {
      const messages = {
        'auth/email-already-in-use': 'Email is already registered.',
        'auth/invalid-email': 'Enter a valid email address.',
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/weak-password': 'Choose a stronger password.',
        'auth/network-request-failed': 'Check your internet connection.',
        'permission-denied': 'Database access denied. Check Firestore rules.',
      };

      Alert.alert(
        'Authentication error',
        messages[error.code] || error.message
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.logo}>💧</Text>
        <Text style={styles.title}>AquaPure</Text>
        <Text style={styles.subtitle}>
          Pure Water. Healthy Life.
        </Text>

        <View style={styles.card}>
          <Text style={styles.heading}>
            {isLogin ? 'Welcome Back' : 'Create Account'}
          </Text>

          {!isLogin && (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
                maxLength={80}
              />

              <Text style={styles.label}>Register as</Text>

              <View style={styles.roleContainer}>
                {['customer', 'dealer'].map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.roleButton,
                      role === item && styles.selectedRole,
                    ]}
                    onPress={() => setRole(item)}
                  >
                    <Text
                      style={[
                        styles.roleText,
                        role === item && styles.selectedRoleText,
                      ]}
                    >
                      {item === 'customer' ? 'Customer' : 'Dealer'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={styles.label}>Email Address</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your email"
            placeholderTextColor="#94A3B8"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Password</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter your password"
            placeholderTextColor="#94A3B8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
          />

          <TouchableOpacity
            style={[
              styles.button,
              loading && { opacity: 0.6 },
            ]}
            onPress={handleAuth}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {isLogin ? 'Login' : 'Register'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            disabled={loading}
            onPress={() => {
              setIsLogin(!isLogin);
              setPassword('');
            }}
          >
            <Text style={styles.switchText}>
              {isLogin
                ? "Don't have an account? Register"
                : 'Already have an account? Login'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#075985',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 55,
    paddingBottom: 40,
  },
  logo: {
    fontSize: 55,
    textAlign: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  subtitle: {
    color: '#BAE6FD',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 25,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 13,
    fontSize: 15,
    color: '#0F172A',
    marginBottom: 16,
  },
  roleContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  roleButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  selectedRole: {
    backgroundColor: '#0369A1',
    borderColor: '#0369A1',
  },
  roleText: {
    color: '#334155',
    fontWeight: '600',
  },
  selectedRoleText: {
    color: '#FFFFFF',
  },
  button: {
    backgroundColor: '#0284C7',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  switchText: {
    textAlign: 'center',
    color: '#0369A1',
    fontSize: 14,
    marginTop: 20,
  },
});
