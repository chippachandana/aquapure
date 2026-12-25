import HomeScreen from './screens/HomeScreen';
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
} from 'react-native';

import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

import { auth, db } from './firebase';
import AuthScreen from './screens/AuthScreen';

export default function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let unsubscribeProfile;

    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }

      setUser(currentUser);
      setProfile(null);
      setProfileError('');

      if (currentUser) {
        setLoading(true);

        unsubscribeProfile = onSnapshot(
          doc(db, 'users', currentUser.uid),
          (snapshot) => {
            setProfile(snapshot.exists() ? snapshot.data() : null);
            setLoading(false);
          },
          (error) => {
            setProfileError(error.message);
            setLoading(false);
          }
        );
      } else {
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) {
        unsubscribeProfile();
      }
    };
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.subtitle}>Loading AquaPure...</Text>
      </View>
    );
  }
  
  if (!user) {
  return <AuthScreen />;
  }
  if (profile && profile.role === 'customer') {
  return <HomeScreen profile={profile} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#075985"
      />

      <Text style={styles.logo}>💧</Text>
      <Text style={styles.title}>AquaPure</Text>

      {profile ? (
        <>
          <Text style={styles.welcome}>
            Welcome, {profile.name}!
          </Text>

          <Text style={styles.subtitle}>
            {profile.role === 'dealer'
              ? 'Dealer Dashboard'
              : 'Customer Dashboard'}
          </Text>

          {profile.role === 'dealer' &&
            profile.status !== 'approved' && (
              <View style={styles.notice}>
                <Text style={styles.noticeText}>
                  Your dealer account is awaiting admin approval.
                </Text>
              </View>
            )}
        </>
      ) : (
        <Text style={styles.subtitle}>
          {profileError || 'Waiting for your account profile...'}
        </Text>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={() => signOut(auth)}
      >
        <Text style={styles.buttonText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#075985',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    fontSize: 65,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 38,
    fontWeight: 'bold',
  },
  welcome: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  subtitle: {
    color: '#BAE6FD',
    fontSize: 17,
    marginTop: 10,
    textAlign: 'center',
  },
  notice: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  noticeText: {
    color: '#92400E',
    textAlign: 'center',
  },
  button: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 13,
    paddingHorizontal: 45,
    borderRadius: 10,
    marginTop: 30,
  },
  buttonText: {
    color: '#075985',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
