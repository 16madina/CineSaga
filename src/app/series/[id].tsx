import { useCatalog } from '../../catalog';
import React, { useState } from 'react';
import { View, ScrollView, Pressable, Share, useWindowDimensions, StyleSheet, Text, Platform, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, useAnimatedScrollHandler, useSharedValue, useAnimatedStyle, interpolate, withSpring } from 'react-native-reanimated';
import { ChevronLeft, Share2, Plus, Check, Play, Lock, Download, CircleCheck, Star, BadgeCheck, Film, Clock, Languages, Sparkles, MessageSquarePlus, ChevronDown } from 'lucide-react-native';
import { byId, producerById, productions, reviews, Episode } from '../../data';
import { posterFor } from '../../posters';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, GlassEdge, Halo } from '../../components/LiquidGlass';
import { PosterArt, PosterCard } from '../../components/Poster';
import { TrailerPreview } from '../../components/TrailerPreview';
import { UnlockSheet } from '../../components/UnlockSheet';

const G = 24;
const TABS = ['Épisodes', 'Détails', 'Avis'] as const;

function RoundGlass({ children, onPress, size = 44 }: { children: React.ReactNode; onPress: () => void; size?: number }) {
  return (
    <Pressable hitSlop={8} onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.92 : 1 }] })}>
      <LiquidGlass radius={size / 2} level="regular" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View>{children}</View>
      </LiquidGlass>
    </Pressable>
  );
}

function Meta({ label }: { label: string }) {
  return (
    <LiquidGlass radius={10} level="subtle" style={{ paddingHorizontal: 11, paddingVertical: 6 }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 12, color: 'rgba(245,241,233,0.85)' }}>{label}</Text>
    </LiquidGlass>
  );
}

function Segmented({ value, onChange }: { value: (typeof TABS)[number]; onChange: (v: (typeof TABS)[number]) => void }) {
  const [w, setW] = useState(0);
  const slot = w / TABS.length;
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(TABS.indexOf(value) * slot, { damping: 18, stiffness: 180 }) }] }));
  return (
    <LiquidGlass radius={24} level="subtle" style={{ height: 48, padding: 4 }}>
      <View style={{ flex: 1 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {slot > 0 && (
          <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: slot, borderRadius: 20, overflow: 'hidden' }, st]}>
            <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 20 }} />
          </Animated.View>
        )}
        <View style={{ flexDirection: 'row', flex: 1 }}>
          {TABS.map((t) => (
            <Pressable key={t} onPress={() => { Haptics.selectionAsync().catch(() => {}); onChange(t); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: value === t ? colors.black : 'rgba(245,241,233,0.7)' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </LiquidGlass>
  );
}

function SeriesDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = byId(id);
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Épisodes');
  const [season, setSeason] = useState(1);
  const [unlockFor, setUnlockFor] = useState<Episode | null>(null);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; });

  const posterH = Math.round(W * 1.5);
  const heroStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(y.value, [-200, 0, posterH], [-100, 0, posterH * 0.4]) }, { scale: interpolate(y.value, [-200, 0], [1.25, 1], 'clamp') }],
  }));
  const headerGlass = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [posterH * 0.45, posterH * 0.7], [0, 1], 'clamp') }));

  if (!p) return null;
  const { hasTitle } = posterFor(p.id);
  const prod = producerById(p.producerId);
  const pr = s.progress[p.id];
  const inList = s.myList.includes(p.id);
  const following = s.following.includes(prod.id);
  const seasons = p.episodes.length > 20 ? 2 : 1;
  const eps = p.episodes.filter((_, i) => seasons === 1 || (season === 1 ? i < 20 : i >= 20));
  const similar = productions.filter((x) => x.id !== p.id && x.genres.some((g) => p.genres.includes(g)));
  const avg = Math.round(p.episodes.reduce((a, e) => a + e.duration, 0) / p.episodes.length);
  const std = Math.round((W - G - 16 * 2) / 2.35);

  const status = (e: Episode) => (e.free ? 'free' : s.unlocked.includes(e.id) || (s.premium && p.original) ? 'owned' : 'locked');
  const play = (e: Episode) => {
    tap();
    if (status(e) === 'locked') setUnlockFor(e);
    else router.push(`/player/${p.id}?ep=${e.number}`);
  };
  const resumeEp = p.episodes[(pr?.episode ?? 1) - 1] ?? p.episodes[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
        {/* Ambiance */}
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
          <Halo color={p.palette[0]} size={W * 2.2} x={W * 0.2} y={posterH * 1.1} opacity={0.6} />
          <Halo color="#D9B77C" size={W * 1.3} x={W} y={posterH * 1.6} opacity={0.12} />
          <Halo color={p.palette[0]} size={W * 1.8} x={W * 0.8} y={posterH * 2.4} opacity={0.4} />
        </View>

        {/* Affiche */}
        <View style={{ height: posterH, overflow: 'hidden' }}>
          <Animated.View style={heroStyle}>
            <PosterArt p={p} width={W} height={posterH} showTitle={false} />
            <TrailerPreview playbackId={p.trailerPlaybackId} active />
            <LinearGradient colors={['rgba(9,9,11,0.55)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 160 }} />
            <LinearGradient colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.95)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: hasTitle ? 90 : posterH * 0.45 }} />
          </Animated.View>
        </View>
        <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.95)', 'rgba(9,9,11,0.5)', 'rgba(9,9,11,0)']} locations={[0, 0.4, 1]}
          style={{ position: 'absolute', left: 0, right: 0, top: posterH - 2, height: 240 }} />

        <Animated.View entering={FadeInDown.duration(500)} style={{ paddingHorizontal: G, marginTop: hasTitle ? 8 : -150 }}>
          {!hasTitle && (
            <>
              {p.original && <Text style={{ fontFamily: fonts.semibold, color: colors.gold, letterSpacing: 2.4, fontSize: 11, marginBottom: 8 }}>CINÉ SAGA ORIGINAL</Text>}
              <Text style={{ fontFamily: fonts.display, color: colors.ivory, fontSize: 38, lineHeight: 42 }}>{p.title}</Text>
            </>
          )}

          {/* Producteur */}
          <Pressable onPress={() => router.push(`/producer/${prod.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: hasTitle ? 0 : 10 }}>
            <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: 'rgba(245,241,233,0.55)' }}>Une production</Text>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory }}>{prod.name}</Text>
            {prod.verified && <BadgeCheck size={15} strokeWidth={1.8} color={colors.gold} />}
          </Pressable>

          {/* Métadonnées */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
            <Meta label={String(p.year)} />
            <Meta label={p.age} />
            <Meta label={p.type === 'Film' ? `${avg} min` : `${p.episodes.length} épisodes`} />
            {p.genres.map((g) => <Meta key={g} label={g} />)}
            {p.origin !== 'Traditionnelle' && <Meta label={`✦ ${p.origin}`} />}
          </View>

          <Text style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: 'rgba(245,241,233,0.82)', marginTop: 18 }}>{p.synopsis}</Text>

          {/* Actions */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24 }}>
            <Pressable onPress={() => play(resumeEp)} style={({ pressed }) => ({ flex: 1, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
              <View style={{ height: 54, borderRadius: 27, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.35, shadowRadius: 16 }}>
                <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <LinearGradient colors={['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 27 }} />
                  <Play size={18} fill={colors.black} color={colors.black} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.black }}>{pr && pr.percent < 1 ? `Reprendre · Ép. ${pr.episode}` : 'Regarder'}</Text>
                </LinearGradient>
                <GlassEdge radius={27} />
              </View>
            </Pressable>
            <RoundGlass size={54} onPress={() => s.toggleList(p.id)}>
              {inList ? <Check size={22} strokeWidth={1.8} color={colors.gold} /> : <Plus size={22} strokeWidth={1.5} color={colors.ivory} />}
            </RoundGlass>
            <RoundGlass size={54} onPress={() => router.push(`/player/${p.id}?ep=1&trailer=1`)}>
              <Film size={20} strokeWidth={1.5} color={colors.ivory} />
            </RoundGlass>
          </View>
          {pr && pr.percent < 1 && (
            <View style={{ marginTop: 14 }}>
              <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)' }}>
                <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${(pr.episode / p.episodes.length) * 100}%`, height: 3, borderRadius: 2 }} />
              </View>
              <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.5)', marginTop: 6 }}>Épisode {pr.episode} sur {p.episodes.length}</Text>
            </View>
          )}

          {/* Producteur */}
          <LiquidGlass radius={22} style={{ marginTop: 28, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => router.push(`/producer/${prod.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: prod.palette[0], alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldBorder }}>
                <Text style={{ fontFamily: fonts.display, color: colors.gold, fontSize: 20 }}>{prod.name[0]}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory }}>{prod.name}</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.5)' }}>
                  {prod.country}{prod.followers > 0 ? ` · ${prod.followers.toLocaleString('fr-FR')} abonnés` : ''}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => { tap(); s.toggleFollow(prod.id); }}>
              {following ? (
                <LiquidGlass radius={18} level="subtle" style={{ height: 36, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Check size={14} strokeWidth={2} color={colors.gold} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory }}>Suivi</Text>
                </LiquidGlass>
              ) : (
                <View style={{ height: 36, borderRadius: 18, overflow: 'hidden' }}>
                  <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 36, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Plus size={14} strokeWidth={2} color={colors.black} />
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.black }}>Suivre</Text>
                  </LinearGradient>
                </View>
              )}
            </Pressable>
          </LiquidGlass>

          {/* Onglets */}
          <View style={{ marginTop: 36 }}>
            <Segmented value={tab} onChange={setTab} />
          </View>

          {tab === 'Épisodes' && (
            <Animated.View key="eps" entering={FadeIn.duration(300)} style={{ marginTop: 20 }}>
              {seasons > 1 && (
                <Pressable onPress={() => { tap(); setSeason(season === 1 ? 2 : 1); }} style={{ alignSelf: 'flex-start', marginBottom: 16 }}>
                  <LiquidGlass radius={18} level="subtle" style={{ height: 36, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory }}>Saison {season}</Text>
                    <ChevronDown size={15} strokeWidth={1.8} color={colors.gold} />
                  </LiquidGlass>
                </Pressable>
              )}
              <View style={{ gap: 12 }}>
                {eps.map((e) => {
                  const st = status(e);
                  const dl = s.downloads.includes(e.id);
                  const watched = pr && e.number < pr.episode;
                  const current = pr && e.number === pr.episode;
                  return (
                    <Pressable key={e.id} onPress={() => play(e)} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}>
                      <LiquidGlass radius={20} level="subtle" style={{ flexDirection: 'row', alignItems: 'center', padding: 10, gap: 14, borderColor: current ? colors.goldBorder : undefined }}>
                        <View style={{ width: 120, height: 72, borderRadius: 14, overflow: 'hidden' }}>
                          <PosterArt p={p} width={120} height={180} showTitle={false} style={{ marginTop: -36 }} />
                          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: st === 'locked' ? 'rgba(9,9,11,0.6)' : 'rgba(9,9,11,0.25)' }]}>
                            <LiquidGlass radius={17} level="regular" style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
                              <View>{st === 'locked' ? <Lock size={15} strokeWidth={1.8} color={colors.gold} /> : <Play size={14} fill={colors.ivory} color={colors.ivory} />}</View>
                            </LiquidGlass>
                          </View>
                          {(watched || current) && (
                            <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                              <View style={{ width: watched ? '100%' : `${(pr!.percent) * 100}%`, height: 3, backgroundColor: colors.gold }} />
                            </View>
                          )}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory }}>Épisode {e.number}</Text>
                          <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 13, color: 'rgba(245,241,233,0.6)', marginTop: 2 }}>{e.title} · {e.duration} min</Text>
                          <Text style={{ fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, marginTop: 6, color: st === 'free' ? '#9FD9AE' : st === 'owned' ? colors.gold : 'rgba(245,241,233,0.4)' }}>
                            {current ? 'EN COURS' : st === 'free' ? 'GRATUIT' : st === 'owned' ? 'DÉBLOQUÉ' : 'VERROUILLÉ'}
                          </Text>
                        </View>
                        {st !== 'locked' && (
                          <Pressable hitSlop={12} onPress={() => { tap(); s.toggleDownload(e.id); }} style={{ paddingRight: 6 }}>
                            {dl ? <CircleCheck size={22} strokeWidth={1.6} color={colors.gold} /> : <Download size={21} strokeWidth={1.5} color="rgba(245,241,233,0.6)" />}
                          </Pressable>
                        )}
                      </LiquidGlass>
                    </Pressable>
                  );
                })}
              </View>
            </Animated.View>
          )}

          {tab === 'Détails' && (
            <Animated.View key="det" entering={FadeIn.duration(300)} style={{ marginTop: 20 }}>
              <LiquidGlass radius={22} style={{ padding: 18, gap: 16 }}>
                {[
                  { I: Film, k: 'Type', v: `${p.type} · ${p.origin}` },
                  { I: Clock, k: 'Durée moyenne', v: `${avg} min` },
                  { I: Languages, k: 'Langues', v: p.languages.join(', ') },
                  { I: Sparkles, k: 'Accès', v: p.free ? 'Entièrement gratuit' : `${p.episodes.filter((e) => e.free).length} épisodes gratuits, puis payant` },
                  { I: BadgeCheck, k: 'Pays', v: p.country },
                ].map(({ I, k, v }) => (
                  <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(217,183,124,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                      <I size={17} strokeWidth={1.5} color={colors.gold} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.5)' }}>{k}</Text>
                      <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.ivory, marginTop: 1 }}>{v}</Text>
                    </View>
                  </View>
                ))}
              </LiquidGlass>
            </Animated.View>
          )}

          {tab === 'Avis' && (
            <Animated.View key="rev" entering={FadeIn.duration(300)} style={{ marginTop: 20, gap: 12 }}>
              <LiquidGlass radius={22} style={{ padding: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 48, color: colors.ivory }}>{p.rating}</Text>
                <View>
                  <View style={{ flexDirection: 'row', gap: 2 }}>
                    {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} strokeWidth={1.5} color={colors.gold} fill={i <= Math.round(p.rating) ? colors.gold : 'transparent'} />)}
                  </View>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.5)', marginTop: 4 }}>2 431 avis</Text>
                </View>
              </LiquidGlass>
              {reviews.map((r) => (
                <LiquidGlass key={r.id} radius={20} level="subtle" style={{ padding: 16 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>{r.name}</Text>
                    <View style={{ flexDirection: 'row', gap: 1 }}>{Array.from({ length: r.stars }).map((_, i) => <Star key={i} size={12} color={colors.gold} fill={colors.gold} />)}</View>
                  </View>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: 'rgba(245,241,233,0.72)', marginTop: 8 }}>{r.text}</Text>
                </LiquidGlass>
              ))}
              <Pressable onPress={() => { tap(); s.showToast('Merci pour votre avis !'); }} style={{ alignSelf: 'flex-start' }}>
                <LiquidGlass radius={20} level="subtle" style={{ height: 40, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <MessageSquarePlus size={16} strokeWidth={1.6} color={colors.gold} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory }}>Écrire un avis</Text>
                </LiquidGlass>
              </Pressable>
            </Animated.View>
          )}
        </Animated.View>

        {/* Similaires */}
        <View style={{ marginTop: 48 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: colors.ivory, letterSpacing: -0.3, paddingHorizontal: G, marginBottom: 16 }}>Vous aimerez aussi</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 16, paddingBottom: 14 }}>
            {similar.map((x) => <PosterCard key={x.id} p={x} width={std} height={Math.round(std * 1.5)} />)}
          </ScrollView>
        </View>
      </Animated.ScrollView>

      {/* En-tête flottant */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 60 }}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, headerGlass]}>
          <BlurView intensity={60} tint="dark" experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(12,11,15,0.45)' }]} />
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.14)' }} />
        </Animated.View>
        <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <RoundGlass onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <ChevronLeft size={22} strokeWidth={1.6} color={colors.ivory} />
          </RoundGlass>
          <Animated.Text numberOfLines={1} style={[{ flex: 1, fontFamily: fonts.displayRegular, fontSize: 18, color: colors.ivory, textAlign: 'center' }, headerGlass]}>{p.title}</Animated.Text>
          <RoundGlass onPress={() => Share.share({ message: `Regarde « ${p.title} » sur Ciné Saga ! cinesaga://series/${p.id}` })}>
            <Share2 size={19} strokeWidth={1.5} color={colors.ivory} />
          </RoundGlass>
        </View>
      </View>

      <UnlockSheet p={p} episode={unlockFor} onClose={() => setUnlockFor(null)} onUnlocked={(e) => router.push(`/player/${p.id}?ep=${e.number}`)} />
    </View>
  );
}

/** Attend le catalogue en ligne : une production de créateur n'est connue qu'une fois chargé (évite le plantage) */
export default function SeriesDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status } = useCatalog();
  if (!byId(id)) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090B', alignItems: 'center', justifyContent: 'center' }}>
        {status === 'loading' ? <ActivityIndicator color="#D9B77C" /> : <Text style={{ color: 'rgba(245,241,233,0.7)' }}>Cette production n’est pas disponible.</Text>}
      </View>
    );
  }
  return <SeriesDetailScreen />;
}
