import React, { useMemo, useState } from 'react';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, FlatList, useWindowDimensions, Pressable, Text, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, useAnimatedScrollHandler, interpolate, FadeIn } from 'react-native-reanimated';
import { Search, Bell, Play, Plus, Check, Info, ChevronRight } from 'lucide-react-native';
import { productions, producers, Production } from '../../data';
import { posterFor } from '../../posters';
import { useStore } from '../../store';
import { useCatalog } from '../../catalog';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, GlassEdge, Halo } from '../../components/LiquidGlass';
import { PosterArt, PosterCard } from '../../components/Poster';
import { TrailerPreview } from '../../components/TrailerPreview';
import { Top10Number } from '../../components/Top10Number';
import { Avatar } from '../../components/TopBar';

const G = 24;          // marge latérale
const GAP = 16;        // espace entre cartes
const SECTION = 48;    // espace entre sections
const FILTERS = ['Pour vous', 'Séries', 'Films', 'Originals'] as const;

/** largeur de carte pour afficher `visible` cartes (la dernière coupée = invitation à défiler) */
const cardW = (screen: number, visible: number) => Math.round((screen - G - GAP * Math.floor(visible)) / visible);

/* ───────────── éléments ───────────── */

function GlassChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}>
      {active ? (
        <View style={{ height: 38, borderRadius: 19, overflow: 'hidden' }}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 38, paddingHorizontal: 18, justifyContent: 'center' }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 19 }} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.black }}>{label}</Text>
          </LinearGradient>
        </View>
      ) : (
        <LiquidGlass radius={19} level="subtle" style={{ height: 38, paddingHorizontal: 18, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.85)' }}>{label}</Text>
        </LiquidGlass>
      )}
    </Pressable>
  );
}

function RoundGlass({ children, onPress, size = 52 }: { children: React.ReactNode; onPress: () => void; size?: number }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}>
      <LiquidGlass radius={size / 2} level="regular" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View>{children}</View>
      </LiquidGlass>
    </Pressable>
  );
}

function Section({ title, onMore, children, first }: { title: string; onMore?: () => void; children: React.ReactNode; first?: boolean }) {
  return (
    <View style={{ marginTop: first ? 28 : SECTION }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: G, marginBottom: 16 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: colors.ivory, letterSpacing: -0.3 }}>{title}</Text>
        {onMore && (
          <Pressable onPress={onMore} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.55)' }}>Voir tout</Text>
            <ChevronRight size={15} strokeWidth={1.6} color="rgba(245,241,233,0.55)" />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}

function Rail({ data, w, h, progress, variant }: { data: Production[]; w: number; h: number; progress?: boolean; variant?: 'portrait' | 'landscape' }) {
  const store = useStore();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={w + GAP}
      contentContainerStyle={{ paddingHorizontal: G, gap: GAP, paddingBottom: 14 }}>
      {data.map((p) => <PosterCard key={p.id} p={p} width={w} height={h} variant={variant} progress={progress ? store.progress[p.id]?.percent : undefined} />)}
    </ScrollView>
  );
}

/* ───────────── carrousel principal ───────────── */

function Dot({ active }: { active: boolean }) {
  const st = useAnimatedStyle(() => ({ width: withTiming(active ? 24 : 6, { duration: 320 }), opacity: withTiming(active ? 1 : 0.35, { duration: 320 }) }));
  return <Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.gold }, st]} />;
}

function Hero({ items, width, height, onIndex }: { items: Production[]; width: number; height: number; onIndex: (i: number) => void }) {
  const [index, setIndex] = useState(0);
  const insets = useSafeAreaInsets();
  const { myList, toggleList, progress } = useStore();
  return (
    <View style={{ height }}>
      <FlatList
        data={items}
        horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.id}
        onMomentumScrollEnd={(e) => { const i = Math.round(e.nativeEvent.contentOffset.x / width); setIndex(i); onIndex(i); }}
        renderItem={({ item: p, index: i }) => {
          const inList = myList.includes(p.id);
          const prog = progress[p.id];
          const { hasTitle } = posterFor(p.id, 'hero');
          const topPad = insets.top + 44; // l'affiche commence sous l'en-tête
          return (
            <View style={{ width, height }}>
              {hasTitle
                ? <View style={{ position: 'absolute', top: topPad, left: 0, right: 0 }}><PosterArt p={p} width={width} height={Math.round(width * 1.5)} variant="hero" showTitle={false} /></View>
                : <PosterArt p={p} width={width} height={height} variant="hero" showTitle={false} />}
              <TrailerPreview playbackId={p.trailerPlaybackId} start={p.trailerStart} active={i === index} delay={5000} maxMs={10000} />
              {hasTitle && <LinearGradient colors={['rgba(9,9,11,0)', '#09090B']} style={{ position: 'absolute', left: 0, right: 0, top: topPad + Math.round(width * 1.5) - 70, height: 72 }} />}
              {/* fondu cinématographique vers l'ambiance */}
              <LinearGradient colors={['rgba(9,9,11,0.55)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 200 }} />
              <LinearGradient colors={['rgba(9,9,11,0)', hasTitle ? 'rgba(9,9,11,0.15)' : 'rgba(9,9,11,0.6)', 'rgba(9,9,11,0.9)']} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: hasTitle ? height * 0.22 : height * 0.6 }} />

              <View style={{ position: 'absolute', left: G, right: G, bottom: 54 }}>
                {!hasTitle && (
                  <>
                    {p.original && <Text style={{ fontFamily: fonts.semibold, color: colors.gold, letterSpacing: 2.4, fontSize: 11, marginBottom: 8 }}>CINÉ SAGA ORIGINAL</Text>}
                    <Text style={{ fontFamily: fonts.display, color: colors.ivory, fontSize: 36, lineHeight: 41, textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 20 }}>{p.title}</Text>
                  </>
                )}
                {!hasTitle && <><Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.7)', marginTop: 12, letterSpacing: 0.3 }}>
                  {p.genres.join('  ·  ')}  ·  {p.type === 'Film' ? `${p.episodes[0].duration} min` : `${p.episodes.length} épisodes`}
                </Text>
                <Text numberOfLines={2} style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: 'rgba(245,241,233,0.88)', marginTop: 10 }}>{p.synopsis}</Text></>}

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 22 }}>
                  <Pressable onPress={() => { tap(); router.push(`/player/${p.id}`); }} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
                    <View style={{ height: 54, borderRadius: 27, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.35, shadowRadius: 16 }}>
                      <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                        <LinearGradient colors={['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 27 }} />
                        <Play size={18} fill={colors.black} color={colors.black} />
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.black }}>{prog && prog.percent < 1 ? `Reprendre · Ép. ${prog.episode}` : 'Regarder'}</Text>
                      </LinearGradient>
                      <GlassEdge radius={27} />
                    </View>
                  </Pressable>
                  <RoundGlass onPress={() => toggleList(p.id)}>
                    {inList ? <Check size={22} strokeWidth={1.8} color={colors.gold} /> : <Plus size={22} strokeWidth={1.5} color={colors.ivory} />}
                  </RoundGlass>
                  <RoundGlass onPress={() => router.push(`/series/${p.id}`)}>
                    <Info size={21} strokeWidth={1.5} color={colors.ivory} />
                  </RoundGlass>
                </View>
              </View>
            </View>
          );
        }}
      />
      <View style={{ position: 'absolute', bottom: 22, alignSelf: 'center', flexDirection: 'row', gap: 6 }}>
        {items.map((p, i) => <Dot key={p.id} active={i === index} />)}
      </View>
    </View>
  );
}

/* ───────────── Top 10 ───────────── */

function Top10({ w }: { w: number }) {
  const h = Math.round(w * 1.5);
  const ranked = [...productions].sort((a, b) => b.rating - a.rating);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 14, paddingBottom: 14 }}>
      {ranked.map((p, i) => (
        <View key={p.id} style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ marginRight: -h * 0.07, zIndex: 0 }}>
            <Top10Number n={i + 1} height={h * 0.82} />
          </View>
          <View style={{ zIndex: 1 }}>
            <PosterCard p={p} width={w} height={h} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

/* ───────────── écran ───────────── */

export default function Home() {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Pour vous');
  const [heroIdx, setHeroIdx] = useState(0);

  // le catalogue en ligne arrive après le premier affichage : « version » force le recalcul
  const { version } = useCatalog();
  const list = useMemo(() => productions.filter((p) =>
    filter === 'Séries' ? p.type !== 'Film' : filter === 'Films' ? p.type === 'Film' : filter === 'Originals' ? p.original : true), [filter, version]); // eslint-disable-line react-hooks/exhaustive-deps
  // nouveautés : les dernières mises en ligne d'abord
  const newest = useMemo(() => [...list].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')), [list]);
  const hero = (newest.length ? newest : productions).slice(0, 5);
  const active = hero[Math.min(heroIdx, hero.length - 1)];
  const continueWatching = productions.filter((p) => store.progress[p.id] && store.progress[p.id].percent < 1);

  // Tailles adaptées à la largeur (téléphone → tablette)
  const isTablet = W >= 700;
  const heroH = isTablet ? Math.min(H * 0.72, 760) : Math.round(insets.top + 44 + W * 1.5 + 24);
  const std = cardW(W, isTablet ? 4.4 : 2.35);
  const big = cardW(W, isTablet ? 3.2 : 1.55);
  const wide = cardW(W, isTablet ? 2.6 : 1.25);
  const top = cardW(W, isTablet ? 4 : 2.1);

  // En-tête : verre progressif au défilement
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });
  const headerGlass = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [heroH * 0.35, heroH * 0.75], [0, 1], 'clamp') }));
  // l'affiche défile normalement avec la page (plus de parallaxe qui la coupait) et s'atténue doucement
  const heroParallax = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, heroH * 0.85], [1, 0.4], 'clamp') }));
  const headerH = insets.top + 108;

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 }}>
        {/* Ambiance : halos aux couleurs de l'affiche active, qui défilent avec le contenu */}
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
          <Animated.View key={active.id} entering={FadeIn.duration(900)} style={StyleSheet.absoluteFill}>
            <Halo color={active.palette[0]} size={W * 2.2} x={W * 0.15} y={heroH * 1.3} opacity={0.6} />
            <Halo color="#D9B77C" size={W * 1.4} x={W * 1.05} y={heroH * 1.5} opacity={0.14} />
            <Halo color={active.palette[0]} size={W * 1.8} x={W * 0.95} y={heroH * 2.4} opacity={0.45} />
            <Halo color="#2C2350" size={W * 1.6} x={0} y={heroH * 3.2} opacity={0.4} />
            <Halo color="#D9B77C" size={W * 1.3} x={W * 0.85} y={heroH * 4} opacity={0.1} />
            <Halo color={active.palette[0]} size={W * 1.8} x={W * 0.2} y={heroH * 4.8} opacity={0.35} />
          </Animated.View>
        </View>
        {/* fondu doux entre l'affiche et l'ambiance (supprime la démarcation) */}
        <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.9)', 'rgba(9,9,11,0.5)', 'rgba(9,9,11,0)']} locations={[0, 0.4, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: heroH - 2, height: 260 }} />

        <View style={{ height: heroH, overflow: 'hidden' }}>
        <Animated.View key={filter} entering={FadeIn.duration(450)} style={heroParallax}>
          <Hero items={hero} width={W} height={heroH} onIndex={setHeroIdx} />
        </Animated.View>
        </View>
        {/* fondu doux entre l'affiche et l'ambiance (supprime la démarcation) */}
        <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.9)', 'rgba(9,9,11,0.5)', 'rgba(9,9,11,0)']} locations={[0, 0.4, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: heroH - 2, height: 260 }} />

        {continueWatching.length > 0 && filter === 'Pour vous' && (
          <Section first title="Continuer à regarder" onMore={() => router.navigate('/list')}>
            <Rail data={continueWatching} w={wide} h={Math.round(wide * 0.56)} variant="landscape" progress />
          </Section>
        )}

        <Section first={!(continueWatching.length > 0 && filter === 'Pour vous')} title="Top 10 du moment" onMore={() => router.navigate('/discover')}>
          <Top10 w={top * 0.78} />
        </Section>

        <Section title="Nouveautés" onMore={() => router.navigate('/discover')}>
          <Rail data={newest} w={std} h={Math.round(std * 1.5)} />
        </Section>

        <Section title="Ciné Saga Originals">
          <Rail data={productions.filter((p) => p.original)} w={big} h={Math.round(big * 1.5)} />
        </Section>

        <Section title="Séries gratuites">
          <Rail data={productions.filter((p) => p.free)} w={std} h={Math.round(std * 1.5)} />
        </Section>

        <Section title="Séries populaires">
          <Rail data={[...productions].sort((a, b) => b.episodes.length - a.episodes.length)} w={std} h={Math.round(std * 1.5)} />
        </Section>

        <Section title="Productions indépendantes">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 12, paddingBottom: 18 }}>
            {producers.map((pr) => (
              <Pressable key={pr.id} onPress={() => { tap(); router.push(`/producer/${pr.id}`); }}>
                <LiquidGlass radius={22} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 12, paddingRight: 20 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: pr.palette[0], alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: fonts.display, color: colors.gold, fontSize: 17 }}>{pr.name[0]}</Text>
                  </View>
                  <View>
                    <Text style={{ fontFamily: fonts.semibold, color: colors.ivory, fontSize: 14 }}>{pr.name}</Text>
                    <Text style={{ fontFamily: fonts.regular, color: 'rgba(245,241,233,0.5)', fontSize: 12 }}>{pr.country}</Text>
                  </View>
                </LiquidGlass>
              </Pressable>
            ))}
          </ScrollView>
          <Rail data={productions.filter((p) => p.producerId !== 'babi-films')} w={std} h={Math.round(std * 1.5)} />
        </Section>

        <Section title="Recommandé pour vous">
          <Rail data={[...productions].sort((a, b) => a.title.localeCompare(b.title))} w={big} h={Math.round(big * 1.5)} />
        </Section>
      </Animated.ScrollView>

      {/* ───── En-tête flottant ───── */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: headerH }}>
        {/* voile de lisibilité permanent, très léger */}
        <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.6)', 'rgba(9,9,11,0)']} style={StyleSheet.absoluteFill} />
        {/* verre progressif */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, headerGlass]}>
          <BlurView intensity={60} tint="dark" experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(12,11,15,0.45)' }]} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.14)' }} />
        </Animated.View>

        <View style={{ paddingTop: insets.top + 6, paddingHorizontal: G, height: insets.top + 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Emblem size={30} />
            <Text style={{ fontFamily: fonts.displayRegular, fontSize: 25, color: colors.ivory, letterSpacing: -0.3 }}>
              Ciné <Text style={{ color: colors.gold }}>Saga</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <Pressable hitSlop={10} onPress={() => { tap(); router.navigate('/discover'); }}>
              <Search size={22} strokeWidth={1.5} color={colors.ivory} />
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push('/notifications'); }}>
              <Bell size={22} strokeWidth={1.5} color={colors.ivory} />
              <View style={{ position: 'absolute', top: 1, right: 1, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.black }} />
            </Pressable>
            <Avatar size={34} onPress={() => router.navigate('/profile')} />
          </View>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 10, alignItems: 'center', height: 54 }}>
          {FILTERS.map((f) => <GlassChip key={f} label={f} active={filter === f} onPress={() => { setFilter(f); setHeroIdx(0); }} />)}
        </ScrollView>
      </View>
    </View>
  );
}
