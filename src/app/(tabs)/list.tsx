import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { productions, byId } from '../../data';
import { useStore } from '../../store';
import { colors, space, radius } from '../../theme';
import { T, Glass, Chip, ProgressBar, EmptyState, SectionHeader, tap } from '../../components/ui';
import { PosterArt, PosterCard } from '../../components/Poster';

const TABS = ['À regarder', 'En cours', 'Terminées', 'Téléchargements', 'Achats'] as const;

export default function MyList() {
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('À regarder');
  const [sortAZ, setSortAZ] = useState(false);

  let items = productions.filter((p) => {
    const pr = s.progress[p.id];
    if (tab === 'À regarder') return s.myList.includes(p.id);
    if (tab === 'En cours') return pr && pr.percent < 1;
    if (tab === 'Terminées') return pr && pr.percent >= 1;
    if (tab === 'Téléchargements') return p.episodes.some((e) => s.downloads.includes(e.id));
    return false;
  });
  if (tab === 'À regarder') items = s.myList.map(byId).filter(Boolean);
  if (sortAZ) items = [...items].sort((a, b) => a.title.localeCompare(b.title));

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: space.xl, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T v="title">Ma liste</T>
          <Pressable onPress={() => { tap(); setSortAZ(!sortAZ); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="swap-vertical" size={16} color={sortAZ ? colors.gold : colors.ivoryDim} />
            <T v="small" style={{ color: sortAZ ? colors.gold : colors.ivoryDim }}>{sortAZ ? 'A → Z' : 'Récents'}</T>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 10, paddingVertical: space.lg }}>
          {TABS.map((t) => <Chip key={t} label={t} active={t === tab} onPress={() => setTab(t)} />)}
        </ScrollView>

        {tab === 'Achats' ? (
          <View style={{ paddingHorizontal: space.xl }}>
            {s.purchases.map((pu) => (
              <Glass key={pu.id} style={{ padding: space.lg, marginBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ionicons name="receipt-outline" size={20} color={colors.gold} />
                <View style={{ flex: 1 }}><T v="label">{pu.label}</T><T v="caption">{pu.date}</T></View>
                <T v="small" style={{ color: colors.gold }}>−{pu.credits} crédits</T>
              </Glass>
            ))}
          </View>
        ) : items.length === 0 ? (
          <EmptyState icon="bookmark-outline" title="Rien pour l’instant" body="Ajoutez des séries depuis l’accueil pour les retrouver ici." action={{ label: 'Explorer le catalogue', onPress: () => router.navigate('/discover') }} />
        ) : (
          <View style={{ paddingHorizontal: space.xl }}>
            {items.map((p, i) => {
              const pr = s.progress[p.id];
              const dl = p.episodes.filter((e) => s.downloads.includes(e.id));
              return (
                <Animated.View key={p.id} entering={FadeInDown.delay(i * 50)} exiting={FadeOut} layout={LinearTransition}>
                  <Pressable onPress={() => router.push(`/series/${p.id}`)}>
                    <Glass style={{ flexDirection: 'row', padding: 10, gap: 14, marginBottom: 12, alignItems: 'center' }}>
                      <View style={{ borderRadius: radius.sm, overflow: 'hidden' }}><PosterArt p={p} width={78} height={104} showTitle={false} /></View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <T v="label">{p.title}</T>
                        <T v="caption">
                          {tab === 'Téléchargements' ? `${dl.length} épisode(s) · ${dl.length * 180} Mo`
                            : pr ? `${p.type} · Dernier vu : Ép. ${pr.episode}` : `${p.type} · ${p.episodes.length} épisodes`}
                        </T>
                        {pr && <ProgressBar value={pr.percent} style={{ marginTop: 6 }} />}
                        <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                          {tab === 'Téléchargements' ? (
                            <Pressable onPress={() => dl.forEach((e) => s.toggleDownload(e.id))}><T v="caption" style={{ color: colors.danger }}>Supprimer</T></Pressable>
                          ) : tab === 'À regarder' ? (
                            <Pressable onPress={() => s.toggleList(p.id)}><T v="caption" style={{ color: colors.ivoryDim }}>Retirer</T></Pressable>
                          ) : null}
                        </View>
                      </View>
                      <Pressable onPress={() => { tap(); router.push(`/player/${p.id}`); }}>
                        <Glass radius={22} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderColor: colors.goldBorder }}>
                          <Ionicons name={pr && pr.percent >= 1 ? 'refresh' : 'play'} size={18} color={colors.ivory} />
                        </Glass>
                      </Pressable>
                    </Glass>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        )}

        <SectionHeader title="Recommandé pour vous" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12 }}>
          {productions.filter((p) => !s.myList.includes(p.id)).map((p) => <PosterCard key={p.id} p={p} width={110} height={160} />)}
        </ScrollView>
      </ScrollView>
    </View>
  );
}
