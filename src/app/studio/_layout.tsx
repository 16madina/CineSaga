import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, router, useSegments } from 'expo-router';
import { useStore } from '../../store';
import { colors } from '../../theme';

/** Le Studio (création, productions, portefeuille) est réservé aux créateurs dont le Studio est activé.
 *  Seules les pages « code partenaire » et « candidature » restent ouvertes à tous. */
const OPEN = ['access', 'apply'];

export default function StudioLayout() {
  const s = useStore();
  const segs = useSegments();
  const page = segs[segs.length - 1] ?? '';
  const open = OPEN.includes(page);
  const allowed = s.partnerStatus === 'actif';

  useEffect(() => {
    if (!s.ready || open || allowed) return;
    if (!s.loggedIn) { router.replace('/auth'); return; }
    router.replace('/studio/access');
  }, [s.ready, open, allowed, s.loggedIn]);

  if (!open && (!s.ready || !allowed)) return <View style={{ flex: 1, backgroundColor: colors.black }} />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black } }} />;
}
