import React from 'react';
import { View, ScrollView, Share, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { producerById, productionsOf } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, space } from '../../theme';
import { T, GoldButton, GhostButton, IconCircle, SectionHeader, EmptyState } from '../../components/ui';
import { PosterCard } from '../../components/Poster';

export default function ProducerChannel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pr = producerById(id);
  const s = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  if (!pr) return null;
  const list = productionsOf(pr.id);
  const following = s.following.includes(pr.id);
  const followers = pr.followers + (following && pr.id !== 'babi-films' ? 1 : 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        <LinearGradient colors={[pr.palette[0], colors.black]} style={{ height: 240, width }}>
          <Ionicons name="film" size={180} color="rgba(217,183,124,0.08)" style={{ position: 'absolute', right: -20, top: 30 }} />
        </LinearGradient>
        <View style={{ paddingHorizontal: space.xl, marginTop: -60 }}>
          <View style={{ width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: colors.gold, backgroundColor: pr.palette[0], alignItems: 'center', justifyContent: 'center' }}>
            <T v="display" style={{ color: colors.gold }}>{pr.name[0]}</T>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md }}>
            <T v="title" style={{ fontSize: 28 }}>{pr.name}</T>
            {pr.verified && <Ionicons name="checkmark-circle" size={20} color={colors.gold} />}
          </View>
          <T v="caption" style={{ marginTop: 2 }}>
            {pr.country}{followers > 0 ? ` · ${followers.toLocaleString('fr-FR')} abonnés` : ''} · {list.length} production(s)
          </T>
          <T v="body" style={{ marginTop: space.md }}>{pr.bio}</T>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: space.lg }}>
            {following
              ? <GhostButton label="Suivi" icon="checkmark" style={{ flex: 1 }} onPress={() => s.toggleFollow(pr.id)} />
              : <GoldButton label="Suivre" icon="add" style={{ flex: 1 }} onPress={() => s.toggleFollow(pr.id)} />}
            <IconCircle icon="share-outline" size={50} onPress={() => Share.share({ message: `Découvre la chaîne ${pr.name} sur Ciné Saga : cinesaga://producer/${pr.id}` })} />
          </View>
        </View>

        {list.length === 0 ? (
          <EmptyState icon="film-outline" title="Bientôt disponible" body="Ce producteur n’a pas encore publié de production." />
        ) : (
          <>
            <SectionHeader title="Productions populaires" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12 }}>
              {[...list].sort((a, b) => b.rating - a.rating).map((p) => <PosterCard key={p.id} p={p} width={150} height={220} />)}
            </ScrollView>
            <SectionHeader title="Dernières publications" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12 }}>
              {[...list].reverse().map((p) => <PosterCard key={p.id} p={p} />)}
            </ScrollView>
            <SectionHeader title="Bandes-annonces" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 12 }}>
              {list.map((p) => (
                <View key={p.id} style={{ width: 240 }}>
                  <GhostButton label={p.title} icon="play-circle-outline" onPress={() => router.push(`/player/${p.id}?ep=1&trailer=1`)} />
                </View>
              ))}
            </ScrollView>
          </>
        )}
      </ScrollView>
      <View style={{ position: 'absolute', top: insets.top + 8, left: space.xl }}>
        <IconCircle icon="chevron-back" size={40} onPress={() => router.back()} />
      </View>
    </View>
  );
}
