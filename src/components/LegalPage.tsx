import React from 'react';
import { View, ScrollView, Text, Pressable, Linking, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Play } from 'lucide-react-native';
import { colors, fonts } from '../theme';
import { LEGAL } from '../legal/info';

export type Section = { h: string; p?: string[]; list?: string[] };

/** Page légale lisible sur l'app ET sur le web (www.cinesagatv.com/...) */
export function LegalPage({ title, intro, sections, children }: { title: string; intro?: string; sections: Section[]; children?: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const maxW = Math.min(width, 760);
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView contentContainerStyle={{ alignItems: 'center', paddingTop: insets.top + 8, paddingBottom: insets.bottom + 60 }}>
        <View style={{ width: maxW, paddingHorizontal: 22 }}>
          <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
              <ChevronLeft size={26} strokeWidth={1.6} color={colors.ivory} />
            </Pressable>
            <Play size={15} fill={colors.gold} color={colors.gold} />
            <Text style={{ fontFamily: fonts.displayRegular, fontSize: 22, color: colors.ivory }}>Ciné <Text style={{ color: colors.gold }}>Saga</Text></Text>
          </View>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bold, fontSize: 30, color: colors.ivory, marginTop: 14 }}>{title}</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: 'rgba(245,241,233,0.5)', marginTop: 6 }}>Dernière mise à jour : {LEGAL.updated}</Text>
          {intro && <Text style={{ fontFamily: fonts.regular, fontSize: 15.5, lineHeight: 24, color: 'rgba(245,241,233,0.85)', marginTop: 18 }}>{intro}</Text>}
          {children}
          {sections.map((s) => (
            <View key={s.h} style={{ marginTop: 26 }}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.gold }}>{s.h}</Text>
              {s.p?.map((t, i) => <Text key={i} style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: 'rgba(245,241,233,0.82)', marginTop: 10 }}>{t}</Text>)}
              {s.list?.map((t, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 10, marginTop: 8, paddingRight: 8 }}>
                  <Text style={{ color: colors.gold, fontSize: 15, lineHeight: 23 }}>•</Text>
                  <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: 'rgba(245,241,233,0.82)' }}>{t}</Text>
                </View>
              ))}
            </View>
          ))}
          <Pressable onPress={() => Linking.openURL(`mailto:${LEGAL.email}`)} style={{ marginTop: 34, paddingTop: 18, borderTopWidth: 1, borderColor: 'rgba(217,183,124,0.2)' }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 20, color: 'rgba(245,241,233,0.6)' }}>
              Une question ? Écrivez-nous à <Text style={{ color: colors.gold }}>{LEGAL.email}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
