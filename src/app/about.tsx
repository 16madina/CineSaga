import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, FileText, ShieldCheck, Users, Baby, CircleHelp, Trash2 } from 'lucide-react-native';
import { colors, fonts } from '../theme';
import { LinkRow } from '../components/LinkRow';
import { LEGAL } from '../legal/info';

export default function About() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 60 }}>
        <Pressable hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} style={{ height: 44, justifyContent: 'center' }}>
          <ChevronLeft size={26} strokeWidth={1.6} color={colors.ivory} />
        </Pressable>
        <Text style={{ fontFamily: fonts.bold, fontSize: 30, color: colors.ivory }}>À propos de CinéSaga</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(245,241,233,0.6)', marginTop: 4 }}>Version {Constants.expoConfig?.version ?? '1.0.0'} · {LEGAL.site.replace('https://', '')}</Text>
        <View style={{ marginTop: 18 }}>
          <LinkRow Icon={FileText} t="Conditions d’utilisation" onPress={() => router.push('/terms')} />
          <LinkRow Icon={ShieldCheck} t="Politique de confidentialité" onPress={() => router.push('/privacy')} />
          <LinkRow Icon={Users} t="Règles de la communauté" onPress={() => router.push('/guidelines')} />
          <LinkRow Icon={Baby} t="Sécurité des enfants" onPress={() => router.push('/child-safety')} />
          <LinkRow Icon={CircleHelp} t="Aide et assistance" onPress={() => router.push('/support')} />
          <LinkRow Icon={Trash2} t="Suppression de compte" onPress={() => router.push('/delete-account')} />
        </View>
        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.4)', marginTop: 24, textAlign: 'center' }}>© 2026 {LEGAL.company}. Tous droits réservés.</Text>
      </ScrollView>
    </View>
  );
}
