import { signOut } from 'firebase/auth';
import React from 'react';
import { Button, Empty, Screen } from '../components/ui';
import { auth } from '../firebase';

export default function DealerStatusScreen({ profile }) {
  const rejected = profile.status === 'rejected';
  return (
    <Screen title="AquaPure Dealer">
      <Empty
        icon={rejected ? '🚫' : '⏳'}
        title={rejected ? 'Application not approved' : `Welcome, ${profile.name}`}
        message={rejected
          ? `Your dealer application was not approved.${profile.rejectionReason ? `\nReason: ${profile.rejectionReason}` : ''}\nPlease contact AquaPure support.`
          : 'Your dealer account is awaiting admin approval. This screen opens the wholesale catalog automatically once you are approved.'}
        action={<Button kind="secondary" label="Logout" onPress={() => signOut(auth)} />}
      />
    </Screen>
  );
}
