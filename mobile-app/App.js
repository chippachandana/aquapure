import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Button, Empty, Screen } from './components/ui';
import { auth, db } from './firebase';
import AuthScreen from './screens/AuthScreen';
import DealerStatusScreen from './screens/DealerStatusScreen';
import ShopApp from './screens/ShopApp';
import { ThemeProvider } from './theme';

function Root() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let unsubscribeProfile = () => {};
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubscribeProfile();
      unsubscribeProfile = () => {};
      setUser(currentUser);
      setProfile(null);
      setProfileError('');
      setLoading(Boolean(currentUser));
      if (!currentUser) return;
      // Live, so an admin's dealer approval shows up here immediately.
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
    });
    return () => {
      unsubscribeAuth();
      unsubscribeProfile();
    };
  }, []);

  if (loading) return <Screen><Empty loading /></Screen>;
  if (!user) return <AuthScreen />;
  if (profile?.role === 'customer' || (profile?.role === 'dealer' && profile.status === 'approved')) {
    return <ShopApp key={user.uid} uid={user.uid} profile={profile} />;
  }
  if (profile?.role === 'dealer') return <DealerStatusScreen profile={profile} />;
  return (
    <Screen title="AquaPure">
      <Empty
        icon="💧"
        title={profile ? 'Use the admin website' : 'Setting up your account'}
        message={profile ? 'This account is not a customer or dealer account.' : profileError || 'Waiting for your account profile...'}
        action={<Button kind="secondary" label="Logout" onPress={() => signOut(auth)} />}
      />
    </Screen>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
