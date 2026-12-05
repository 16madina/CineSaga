import React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { productionsOf } from '../../data';
import { colors, space, radius } from '../../theme';
import { T, Glass, GoldButton, Screen, ScreenHeader } from '../../components/ui';
import { PosterArt } from '../../components/Poster';

export default function MyProductions() {
  const mine = productionsOf('babi-films');
  return (
    <Screen header={<ScreenHeader title="Mes productions" subtitle={`${mine.length} publiées · 1 brouillon`} />}>
      <View style={{ paddingHorizontal: space.xl }}>
        <Pressable onPress={() => router.push('/studio/create')}>
          <Glass style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: 12, marginBottom: 12, borderColor: colors.goldBorder }}>
            <Ionicons name="document-text-outline" size={22} color={colors.gold} />
            <View style={{ flex: 1 }}><T v="label">Les Nuits de Treichville</T><T v="caption">Brouillon · étape 2/5 · enregistré automatiquement</T></View>
            <T v="caption" style={{ color: colors.gold }}>Reprendre</T>
          </Glass>
        </Pressable>
        {mine.map((p, i) => (
          <Pressable key={p.id} onPress={() => router.push(`/series/${p.id}`)}>
            <Glass style={{ flexDirection: 'row', padding: 10, gap: 14, marginBottom: 12, alignItems: 'center' }}>
              <View style={{ borderRadius: radius.sm, overflow: 'hidden' }}><PosterArt p={p} width={64} height={90} showTitle={false} /></View>
              <View style={{ flex: 1, gap: 3 }}>
                <T v="label">{p.title}</T>
                <T v="caption">{p.type} · {p.episodes.length} épisode(s)</T>
                <T v="caption" style={{ color: colors.ivoryDim }}>{(812000 / (i + 1)).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} vues · ★ {p.rating}</T>
              </View>
              <View style={{ backgroundColor: 'rgba(127,203,143,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <T v="caption" style={{ color: colors.success }}>Publié</T>
              </View>
            </Glass>
          </Pressable>
        ))}
        <GoldButton label="Créer une production" icon="add" style={{ marginTop: space.md }} onPress={() => router.push('/studio/create')} />
      </View>
    </Screen>
  );
}
