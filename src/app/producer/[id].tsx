import { Image } from 'expo-image';
import React, { useState } from 'react';
import { useCatalog } from '../../catalog';
import { Alert, Platform } from 'react-native';
import { View, ScrollView, Pressable, Text, Share, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ChevronLeft, Share2, Bell, BellRing, BadgeCheck, MapPin, UsersRound, Clapperboard, Play, Calendar, Flag } from 'lucide-react-native';
import { producerById, productionsOf, Production } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, GlassEdge, Halo } from '../../components/LiquidGlass';
import { PosterArt, PosterCard } from '../../components/Poster';
import { CreatorAvatar, FollowButton, fmtCount } from '../../components/CreatorBits';

const G = 20;
const TABS = ['Productions', 'Films', 'Séries', 'Bandes-annonces', 'À propos'] as const;
type Tab = (typeof TABS)[number];

function RoundGlass({ children, onPress }: { children: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable hitSlop={8} onPress={() => { tap(); onPress(); }}>
      <LiquidGlass radius={21} level="regular" style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
        <View>{children}</View>
      </LiquidGlass>
    </Pressable>
  );
}

export default function CreatorProfile() {
  const { version: catalogVersion } = useCatalog(); // re-rendu quand le catalogue en ligne change
  const { id } = useLocalSearchParams<{ id: string }>();
  const pr = producerById(id);
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('Productions');
  const [notify, setNotify] = useState(true);
  if (!pr) return null;

  const blockedNow = s.blocked.includes(pr.id);
  const sendReport = (reason: string) => { s.report({ producerId: pr.id }, reason); s.showToast('Merci, notre équipe examinera ce signalement sous 24 h'); };
  const moderate = () => {
    if (Platform.OS === 'web') { const r = window.prompt('Signaler ce créateur : décrivez le problème'); if (r) sendReport(r); return; }
    Alert.alert(pr.name, 'Que souhaitez-vous faire ?', [
      { text: 'Signaler un contenu inapproprié', onPress: () => Alert.alert('Motif du signalement', undefined, [
        ...['Contenu sexuel ou mise en danger de mineurs', 'Violence ou haine', 'Arnaque ou usurpation', 'Droits d’auteur', 'Autre'].map((r) => ({ text: r, onPress: () => sendReport(r) })),
        { text: 'Annuler', style: 'cancel' as const },
      ]) },
      { text: blockedNow ? 'Débloquer ce créateur' : 'Bloquer ce créateur', style: 'destructive', onPress: () => { s.toggleBlock(pr.id); s.showToast(blockedNow ? 'Créateur débloqué' : 'Créateur bloqué : ses contenus sont masqués'); if (!blockedNow) router.back(); } },
      { text: 'Annuler', style: 'cancel' },
    ]);
  };
  const prods = productionsOf(pr.id);
  const films = prods.filter((p) => p.type === 'Film');
  const series = prods.filter((p) => p.type !== 'Film');
  const following = s.following.includes(pr.id);
  const bannerH = Math.round(W * 0.62);
  const cardW = Math.floor((W - G * 2 - 14) / 2);
  const cover: Production | undefined = [...prods].sort((a, b) => b.rating - a.rating)[0];

  const grid = (list: Production[]) => list.length ? (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {list.map((p) => <PosterCard key={p.id} p={p} width={cardW} height={Math.round(cardW * 1.5)} r={18} />)}
    </View>
  ) : (
    <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(245,241,233,0.55)', textAlign: 'center', marginTop: 30 }}>Aucune production dans cette catégorie pour le moment.</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        {/* Bannière */}
        <View style={{ height: bannerH, overflow: 'hidden' }}>
          {pr.bannerUrl ? <Image source={{ uri: pr.bannerUrl }} style={{ width: W, height: bannerH }} contentFit="cover" transition={250} />
            : cover ? <PosterArt p={cover} width={W} height={bannerH} variant="landscape" showTitle={false} />
            : <LinearGradient colors={[pr.palette[0], colors.black]} style={StyleSheet.absoluteFill} />}
          <LinearGradient colors={['rgba(9,9,11,0.55)', 'rgba(9,9,11,0.15)', colors.black]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
        </View>
        <View style={[StyleSheet.absoluteFill, { top: bannerH * 0.6, overflow: 'hidden' }]} pointerEvents="none">
          <Halo color={pr.palette[0]} size={W * 1.8} x={W * 0.2} y={W * 0.6} opacity={0.4} />
        </View>

        {/* Identité */}
        <View style={{ paddingHorizontal: G, marginTop: -52 }}>
          <CreatorAvatar pr={pr} size={96} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 30, color: colors.ivory, flexShrink: 1 }}>{pr.name}</Text>
            {pr.verified && <BadgeCheck size={22} strokeWidth={2} color={colors.black} fill={colors.gold} />}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <MapPin size={14} strokeWidth={1.7} color={colors.gold} />
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.75)' }}>{pr.country}</Text>
            </View>
            {pr.followers > 0 && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <UsersRound size={14} strokeWidth={1.7} color={colors.gold} />
                <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.75)' }}>{fmtCount(pr.followers)} abonnés</Text>
              </View>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Clapperboard size={14} strokeWidth={1.7} color={colors.gold} />
              <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.75)' }}>{prods.length} productions</Text>
            </View>
          </View>
          <Text style={{ fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 21, color: 'rgba(245,241,233,0.8)', marginTop: 12 }}>{pr.bio}</Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
            <FollowButton pr={pr} />
            {following && (
              <Animated.View entering={FadeIn}>
                <RoundGlass onPress={() => { setNotify(!notify); s.showToast(notify ? 'Notifications désactivées' : 'Vous serez averti des nouvelles sorties'); }}>
                  {notify ? <BellRing size={18} strokeWidth={1.6} color={colors.gold} /> : <Bell size={18} strokeWidth={1.6} color={colors.ivory} />}
                </RoundGlass>
              </Animated.View>
            )}
            <RoundGlass onPress={() => Share.share({ message: `Découvre ${pr.name} sur Ciné Saga : https://www.cinesagatv.com/producer/${pr.id}` })}>
              <Share2 size={18} strokeWidth={1.6} color={colors.ivory} />
            </RoundGlass>
            <RoundGlass onPress={moderate}>
              <Flag size={18} strokeWidth={1.6} color={colors.ivory} />
            </RoundGlass>
          </View>
        </View>

        {/* Onglets internes */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 22, marginTop: 28 }}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => { Haptics.selectionAsync().catch(() => {}); setTab(t); }} style={{ paddingBottom: 10, borderBottomWidth: 2, borderColor: tab === t ? colors.gold : 'transparent' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: tab === t ? colors.ivory : 'rgba(245,241,233,0.5)' }}>{t}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(245,241,233,0.12)' }} />

        <Animated.View key={tab} entering={FadeIn.duration(250)} style={{ paddingHorizontal: G, marginTop: 20 }}>
          {tab === 'Productions' && grid(prods)}
          {tab === 'Films' && grid(films)}
          {tab === 'Séries' && grid(series)}
          {tab === 'Bandes-annonces' && (
            <View style={{ gap: 14 }}>
              {prods.map((p) => (
                <Pressable key={p.id} onPress={() => { tap(); router.push(`/player/${p.id}?ep=1&trailer=1`); }}>
                  <View style={{ height: Math.round((W - G * 2) * 0.5), borderRadius: 18, overflow: 'hidden' }}>
                    <PosterArt p={p} width={W - G * 2} height={Math.round((W - G * 2) * 0.5)} variant="landscape" showTitle={false} />
                    <LinearGradient colors={['rgba(9,9,11,0.1)', 'rgba(9,9,11,0.85)']} style={StyleSheet.absoluteFill} />
                    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
                      <LiquidGlass radius={28} level="strong" style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
                        <View><Play size={22} color={colors.ivory} fill={colors.ivory} style={{ marginLeft: 3 }} /></View>
                      </LiquidGlass>
                    </View>
                    <Text style={{ position: 'absolute', left: 14, bottom: 12, fontFamily: fonts.display, fontSize: 20, color: colors.ivory }}>{p.title}</Text>
                    <GlassEdge radius={18} />
                  </View>
                </Pressable>
              ))}
            </View>
          )}
          {tab === 'À propos' && (
            <LiquidGlass radius={22} style={{ padding: 18, gap: 14 }}>
              <Text style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: 'rgba(245,241,233,0.85)' }}>{pr.bio}</Text>
              {[
                { I: MapPin, k: 'Pays', v: pr.country },
                { I: Clapperboard, k: 'Productions', v: `${series.length} série${series.length > 1 ? 's' : ''} · ${films.length} film${films.length > 1 ? 's' : ''}` },
                { I: BadgeCheck, k: 'Statut', v: pr.verified ? 'Créateur vérifié Ciné Saga' : 'Créateur indépendant' },
                { I: Calendar, k: 'Sur Ciné Saga depuis', v: '2026' },
              ].map(({ I, k, v }) => (
                <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <I size={17} strokeWidth={1.6} color={colors.gold} />
                  <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: 'rgba(245,241,233,0.5)', width: 120 }}>{k}</Text>
                  <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.ivory }}>{v}</Text>
                </View>
              ))}
            </LiquidGlass>
          )}
        </Animated.View>
      </ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <RoundGlass onPress={() => (router.canGoBack() ? router.back() : router.replace('/creators'))}>
          <ChevronLeft size={22} strokeWidth={1.6} color={colors.ivory} />
        </RoundGlass>
      </View>
    </View>
  );
}
