import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useStore } from '../store';
import { colors, space } from '../theme';
import { T, Glass, GoldButton, Screen, ScreenHeader } from '../components/ui';

const FAQ = [
  ['Comment débloquer un épisode ?', 'Touchez un épisode verrouillé, puis utilisez vos crédits ou passez Premium.'],
  ['Comment devenir producteur ?', 'Rendez-vous dans l’onglet Studio et touchez « Devenir producteur ».'],
  ['Les créations IA sont-elles acceptées ?', 'Oui : précisez « Assistée » ou « Générée par IA » et confirmez vos droits de diffusion.'],
  ['Quand suis-je payé·e ?', 'Les revenus sont disponibles chaque mois. Le retrait est versé sous 3 jours ouvrés.'],
  ['Comment fonctionne la commission ?', 'Une commission plateforme configurable est appliquée sur les revenus générés.'],
];

export default function Help() {
  const s = useStore();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen header={<ScreenHeader title="Aide & support" subtitle="FAQ, ressources, conditions" />}>
      <View style={{ paddingHorizontal: space.xl }}>
        {FAQ.map(([q, a], i) => (
          <Pressable key={q} onPress={() => setOpen(open === i ? null : i)}>
            <Glass style={{ padding: space.lg, marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                <T v="label" style={{ flex: 1 }}>{q}</T>
                <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={colors.gold} />
              </View>
              {open === i && <Animated.View entering={FadeIn}><T v="small" style={{ color: colors.ivoryDim, marginTop: 8 }}>{a}</T></Animated.View>}
            </Glass>
          </Pressable>
        ))}
        <GoldButton label="Contacter le support" icon="chatbubble-ellipses" style={{ marginTop: space.lg }} onPress={() => s.showToast('Message envoyé au support (simulation)')} />
        <T v="caption" style={{ marginTop: space.xl, textAlign: 'center' }}>Conditions d’utilisation et politique de confidentialité : textes juridiques à fournir avant la mise en production.</T>
      </View>
    </Screen>
  );
}
