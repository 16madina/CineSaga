import React from 'react';
import { View, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useStore } from '../../store';
import { productionsOf } from '../../data';
import { colors, space, radius } from '../../theme';
import { T, Glass, GoldButton, Row, Backdrop, IconName } from '../../components/ui';
import { PosterCard } from '../../components/Poster';

const STATS: { icon: IconName; label: string; value: string; delta: string }[] = [
  { icon: 'eye-outline', label: 'Vues', value: '2 345 890', delta: '+18 %' },
  { icon: 'time-outline', label: 'Temps de visionnage', value: '412 k h', delta: '+9 %' },
  { icon: 'people-outline', label: 'Abonnés', value: '87 430', delta: '+4 %' },
  { icon: 'cash-outline', label: 'Revenus (mois)', value: '1 280 $', delta: '+32 %' },
];

function Bars() {
  const data = [0.35, 0.5, 0.42, 0.6, 0.55, 0.72, 0.68, 0.85, 0.78, 0.95];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 90, gap: 8, marginTop: space.md }}>
      {data.map((v, i) => (
        <LinearGradient key={i} colors={i === data.length - 1 ? ['#F1D7A4', '#B8904F'] : ['rgba(217,183,124,0.55)', 'rgba(217,183,124,0.12)']}
          style={{ flex: 1, height: `${v * 100}%`, borderRadius: 6 }} />
      ))}
    </View>
  );
}

function BecomeProducer() {
  const { setProducer, showToast } = useStore();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: space.xl, paddingBottom: 140 }}>
      <T v="title">Ciné Saga Studio</T>
      <T v="display" style={{ fontSize: 40, lineHeight: 46, marginTop: space.xl }}>Votre histoire mérite le grand écran.</T>
      <T v="body" style={{ marginTop: space.md }}>Publiez vos films, séries et mini-séries — tournés ou générés par IA — et touchez un public international.</T>
      {([
        ['cloud-upload-outline', 'Publiez en quelques minutes', 'Vidéos jusqu’à 10 Go, encodage automatique.'],
        ['sparkles-outline', 'Créations IA bienvenues', 'Traditionnelles, assistées ou générées par IA.'],
        ['wallet-outline', 'Monétisez', 'Épisodes payants, séries complètes, catalogue Premium.'],
        ['stats-chart-outline', 'Pilotez', 'Vues, abonnés et revenus en temps réel.'],
      ] as [IconName, string, string][]).map(([i, t, s]) => <View key={t} style={{ marginTop: space.md }}><Row icon={i} title={t} subtitle={s} onPress={() => {}} right={<View />} /></View>)}
      <GoldButton label="Devenir producteur" icon="sparkles" style={{ marginTop: space.xl }} onPress={() => { setProducer(true); showToast('Bienvenue dans Ciné Saga Studio'); }} />
    </ScrollView>
  );
}

export default function Studio() {
  const { isProducer } = useStore();
  const insets = useSafeAreaInsets();
  const mine = productionsOf('babi-films');
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Backdrop tint="#3A2410" />
      {!isProducer ? <BecomeProducer /> : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 140, paddingHorizontal: space.xl }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <T v="title">Studio</T>
              <T v="body">Créez · Publiez · Monétisez</T>
            </View>
            <Ionicons name="notifications-outline" size={22} color={colors.ivory} onPress={() => router.push('/notifications')} />
          </View>

          <Animated.View entering={FadeInDown}>
            <Glass radius={radius.xl} style={{ marginTop: space.xl, padding: space.xl, borderColor: colors.goldBorder }}>
              <LinearGradient colors={['rgba(217,183,124,0.22)', 'rgba(217,183,124,0)']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }} style={{ position: 'absolute', inset: 0 } as any} />
              <Ionicons name="videocam" size={90} color="rgba(217,183,124,0.18)" style={{ position: 'absolute', right: 12, top: 12 }} />
              <T v="display" style={{ fontSize: 30, lineHeight: 34 }}>Donnez vie{'\n'}à vos histoires</T>
              <GoldButton small label="Créer une production" icon="add" style={{ marginTop: space.lg, alignSelf: 'flex-start' }} onPress={() => router.push('/studio/create')} />
            </Glass>
          </Animated.View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: space.xl }}>
            {STATS.map((s, i) => (
              <Animated.View key={s.label} entering={FadeInDown.delay(80 * i)} style={{ width: '47.5%' }}>
                <Glass style={{ padding: space.lg }}>
                  <Ionicons name={s.icon} size={18} color={colors.gold} />
                  <T v="h2" style={{ marginTop: 10 }}>{s.value}</T>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
                    <T v="caption">{s.label}</T>
                    <T v="caption" style={{ color: colors.success }}>{s.delta}</T>
                  </View>
                </Glass>
              </Animated.View>
            ))}
          </View>

          <Glass style={{ padding: space.lg, marginTop: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <T v="label">Évolution des performances</T>
              <T v="caption">10 dernières semaines</T>
            </View>
            <Bars />
          </Glass>

          <T v="h2" style={{ marginTop: space.xxl, marginBottom: space.md }}>Mes productions</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.xl }} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12 }}>
            {mine.map((p) => <PosterCard key={p.id} p={p} width={110} height={160} badge="PUBLIÉ" />)}
          </ScrollView>

          <View style={{ marginTop: space.xl }}>
            <Row icon="albums-outline" title="Mes productions" subtitle={`${mine.length} publiées · 1 brouillon`} onPress={() => router.push('/studio/productions')} />
            <Row icon="document-text-outline" title="Mes brouillons" subtitle="Les Nuits de Treichville — étape 2/5" onPress={() => router.push('/studio/create')} />
            <Row icon="wallet-outline" title="Mes revenus & portefeuille" subtitle="Solde, retraits, transactions" onPress={() => router.push('/studio/wallet')} />
            <Row icon="tv-outline" title="Ma chaîne" subtitle="Page publique Babi Films" onPress={() => router.push('/producer/babi-films')} />
            <Row icon="chatbubbles-outline" title="Ma communauté" subtitle="Abonnés et commentaires" onPress={() => router.push('/series/deuxieme-epouse')} />
            <Row icon="school-outline" title="Ressources" subtitle="Guides et bonnes pratiques" onPress={() => router.push('/help')} />
          </View>
        </ScrollView>
      )}
    </View>
  );
}
