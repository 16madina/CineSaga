import React, { useMemo, useRef, useState } from 'react';
import { useCatalog } from '../../catalog';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, Pressable, Text, TextInput, Modal, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import {
  Play, Bell, Search, X, Flame, MapPin, ChevronDown, Crown, CirclePlay, TrendingUp, Layers, Clapperboard,
  Trophy, Heart, Film, ChevronRight, Check, LucideIcon,
} from 'lucide-react-native';
import { productions, producerById, Production } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, GlassEdge, Halo } from '../../components/LiquidGlass';
import { PosterArt, PosterCard } from '../../components/Poster';

const G = 24;
const GAP = 14;

/* ───────────── petits éléments ───────────── */

function FilterChip({ label, Icon, active, caret, onPress }: { label: string; Icon: LucideIcon; active?: boolean; caret?: boolean; onPress: () => void }) {
  const content = (
    <>
      <Icon size={17} strokeWidth={1.7} color={active ? colors.black : colors.gold}  />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: active ? colors.black : colors.ivory }}>{label}</Text>
      {caret && <ChevronDown size={15} strokeWidth={2} color={active ? colors.black : colors.ivory} />}
    </>
  );
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}>
      {active ? (
        <View style={{ height: 42, borderRadius: 21, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.4, shadowRadius: 12 }}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 42, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 21 }} />
            {content}
          </LinearGradient>
        </View>
      ) : (
        <LiquidGlass radius={21} level="subtle" style={{ height: 42, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {content}
        </LiquidGlass>
      )}
    </Pressable>
  );
}

function SectionTitle({ Icon, title, onMore }: { Icon?: LucideIcon; title: string; onMore?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: G, marginTop: 36, marginBottom: 16, gap: 10 }}>
      {Icon && <Icon size={24} strokeWidth={1.6} color={colors.gold} />}
      <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 20, color: colors.ivory, letterSpacing: -0.3 }}>{title}</Text>
      {onMore && (
        <Pressable onPress={onMore} hitSlop={12} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.55)' }}>Voir tout</Text>
          <ChevronRight size={15} strokeWidth={1.6} color="rgba(245,241,233,0.55)" />
        </Pressable>
      )}
    </View>
  );
}

/** Carte « Reprendre la lecture » : affiche entière + épisode + progression */
function ResumeCard({ p, w }: { p: Production; w: number }) {
  const { progress } = useStore();
  const pr = progress[p.id];
  const h = Math.round(w * 1.5);
  return (
    <Pressable onPress={() => { tap(); router.push(`/player/${p.id}?ep=${pr?.episode ?? 1}`); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View style={{ width: w, height: h, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }}>
        <PosterArt p={p} width={w} height={h} />
        <LinearGradient colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.85)', 'rgba(9,9,11,0.98)']} locations={[0, 0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: Math.round(h * 0.32) }} />
        <View style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ivory }}>
            Ép. {pr?.episode ?? 1} sur {p.episodes.length} • {Math.round((pr?.percent ?? 0) * 100)} %
          </Text>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)', marginTop: 7 }}>
            <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${Math.max(4, (pr?.percent ?? 0) * 100)}%`, height: 4, borderRadius: 2 }} />
          </View>
        </View>
        <GlassEdge radius={20} />
      </View>
    </Pressable>
  );
}

/** Carte tendance avec badge « TOP n » */
function TrendCard({ p, rank, w }: { p: Production; rank: number; w: number }) {
  return (
    <View>
      <PosterCard p={p} width={w} height={Math.round(w * 1.5)} r={20} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 10, left: 10, borderRadius: 9, overflow: 'hidden' }}>
        <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4 }}>
          <Crown size={12} strokeWidth={2} color={colors.black} fill={colors.black} />
          <Text style={{ fontFamily: fonts.bold, fontSize: 11, color: colors.black }}>TOP {rank}</Text>
        </LinearGradient>
      </View>
    </View>
  );
}

/** Tuile « collection » : affiche en fond + voile teinté + titre */
function CollectionTile({ label, p, tint, w, onPress }: { label: string; p?: Production; tint: string; w: number; onPress: () => void }) {
  const h = Math.round(w * 1.15);
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View style={{ width: w, height: h, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.anthracite }}>
        {p && <PosterArt p={p} width={w} height={h} variant="landscape" showTitle={false} />}
        <LinearGradient colors={[`${tint}33`, `${tint}CC`, 'rgba(9,9,11,0.95)']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', left: 10, right: 10, bottom: 14, alignItems: 'center' }}>
          <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 21, color: colors.ivory, textAlign: 'center' }}>{label}</Text>
          <View style={{ width: 30, height: 2, borderRadius: 1, backgroundColor: colors.gold, marginTop: 7 }} />
        </View>
        <GlassEdge radius={20} gold />
      </View>
    </Pressable>
  );
}

/** Tuile genre : affiche représentative + nom en italique doré */
function GenreTile({ genre, p, w, onPress }: { genre: string; p?: Production; w: number; onPress: () => void }) {
  const h = Math.round(w * 1.15);
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View style={{ width: w, height: h, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.anthracite }}>
        {p && <PosterArt p={p} width={w} height={h} variant="landscape" showTitle={false} />}
        <LinearGradient colors={['rgba(9,9,11,0.1)', 'rgba(9,9,11,0.85)']} style={StyleSheet.absoluteFill} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.display, fontSize: 20, color: colors.ivory, paddingHorizontal: 8 }}>{genre}</Text>
          <View style={{ width: 34, height: 2, borderRadius: 1, backgroundColor: colors.gold, marginTop: 5 }} />
        </View>
        <GlassEdge radius={20} />
      </View>
    </Pressable>
  );
}

/** Panneau de sélection en verre (pays, genres) */
function PickerSheet({ title, options, value, onPick, onClose }: { title: string; options: string[]; value: string | null; onPick: (v: string | null) => void; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' }} onPress={onClose} />
      <LiquidGlass radius={28} level="strong" style={{ paddingTop: 10, paddingHorizontal: 22, paddingBottom: insets.bottom + 16, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(245,241,233,0.3)', marginBottom: 14 }} />
        <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory, marginBottom: 6 }}>{title}</Text>
        <ScrollView style={{ maxHeight: 380 }}>
          {[null, ...options].map((o) => {
            const on = value === o;
            return (
              <Pressable key={o ?? 'all'} onPress={() => { tap(); onPick(o); onClose(); }} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 }}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: on ? colors.gold : colors.ivory }}>{o ?? 'Tous'}</Text>
                {on && <Check size={18} strokeWidth={2} color={colors.gold} />}
              </Pressable>
            );
          })}
        </ScrollView>
      </LiquidGlass>
    </Modal>
  );
}

/* ───────────── écran ───────────── */

export default function Discover() {
  const { version: catalogVersion } = useCatalog(); // re-rendu quand le catalogue en ligne change
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const inputRef = useRef<any>(null);

  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const [country, setCountry] = useState<string | null>(null);
  const [genre, setGenre] = useState<string | null>(null);
  const [premiumOnly, setPremiumOnly] = useState(false);
  const [collection, setCollection] = useState<null | 'originals' | 'top' | 'love'>(null);
  const [sheet, setSheet] = useState<null | 'country' | 'genre'>(null);

  const countries = useMemo(() => [...new Set(productions.map((p) => p.country).filter(Boolean))].sort(), [productions.length, catalogVersion]);
  const genres = useMemo(() => [...new Set(productions.flatMap((p) => p.genres))].sort(), [productions.length, catalogVersion]);
  const ranked = useMemo(() => [...productions].sort((a, b) => b.rating - a.rating), [productions.length, catalogVersion]);
  const resume = productions.filter((p) => store.progress[p.id] && store.progress[p.id].percent < 1);

  const filtering = !!(q.trim() || country || genre || premiumOnly || collection);
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = productions.filter((p) => {
      if (s) {
        const hay = `${p.title} ${producerById(p.producerId)?.name ?? ''} ${p.genres.join(' ')} ${p.country}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (country && p.country !== country) return false;
      if (genre && !p.genres.includes(genre)) return false;
      if (premiumOnly && p.free) return false;
      if (collection === 'originals' && !p.original) return false;
      if (collection === 'love' && !p.genres.includes('Romance')) return false;
      return true;
    });
    if (collection === 'top') list = list.sort((a, b) => b.rating - a.rating).slice(0, 10);
    return list;
  }, [q, country, genre, premiumOnly, collection, productions.length]);

  const reset = () => { setQ(''); setCountry(null); setGenre(null); setPremiumOnly(false); setCollection(null); };

  // tailles adaptées à l'écran
  const card = Math.round((W - G - GAP * 2) / 2.35);
  const tile = Math.floor((W - G * 2 - GAP * 2) / 3);
  const gridW = Math.floor((W - G * 2 - GAP) / 2);

  // affiche représentative pour chaque genre
  // Rangées par genre : ordre éditorial, puis les autres genres du catalogue
  const GENRE_RAILS: { title: string; match: string[] }[] = [
    { title: 'Horreur', match: ['Horreur', 'Fantastique'] },
    { title: 'Comédie', match: ['Comédie'] },
    { title: 'Mystique', match: ['Mystique', 'Fantastique'] },
    { title: 'Romance', match: ['Romance'] },
    { title: 'Drame', match: ['Drame'] },
    { title: 'Action', match: ['Action'] },
  ];
  const covered = new Set(GENRE_RAILS.flatMap((r) => r.match));
  const rails = [...GENRE_RAILS, ...genres.filter((g) => !covered.has(g)).map((g) => ({ title: g, match: [g] }))]
    .map((r) => ({ ...r, items: ranked.filter((p) => p.genres.some((g) => r.match.includes(g))) }))
    .filter((r) => r.items.length > 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      {/* ambiance */}
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#7A2A1A" size={W * 2} x={W * 0.9} y={0} opacity={0.45} />
        <Halo color="#D9B77C" size={W * 1.4} x={0} y={W * 1.6} opacity={0.08} />
        <Halo color="#5A1838" size={W * 1.8} x={W} y={W * 2.6} opacity={0.3} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 150 }}>
        {/* En-tête */}
        <View style={{ paddingHorizontal: G, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Emblem size={30} />
            <Text style={{ fontFamily: fonts.displayRegular, fontSize: 25, color: colors.ivory, letterSpacing: -0.3 }}>
              Ciné <Text style={{ color: colors.gold }}>Saga</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push('/notifications'); }}>
              <Bell size={22} strokeWidth={1.5} color={colors.ivory} />
              <View style={{ position: 'absolute', top: 1, right: 1, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold, borderWidth: 1, borderColor: colors.black }} />
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { tap(); setSearching(true); setTimeout(() => inputRef.current?.focus(), 80); }}>
              <Search size={22} strokeWidth={1.5} color={colors.ivory} />
            </Pressable>
          </View>
        </View>

        <View style={{ paddingHorizontal: G, marginTop: 10 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 34, color: colors.ivory, letterSpacing: -0.6 }}>Découvrir</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 16, color: 'rgba(245,241,233,0.6)', marginTop: 2 }}>Trouvez votre prochaine histoire</Text>
        </View>

        {/* Recherche (ouverte depuis la loupe) */}
        {searching && (
          <Animated.View entering={FadeInDown.duration(250)} style={{ paddingHorizontal: G, marginTop: 16 }}>
            <LiquidGlass radius={24} level="regular" style={{ height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
              <Search size={18} strokeWidth={1.6} color={colors.gold} />
              <TextInput ref={inputRef} value={q} onChangeText={setQ} placeholder="Titre, producteur, genre, pays…" placeholderTextColor="rgba(245,241,233,0.4)"
                returnKeyType="search" style={{ flex: 1, color: colors.ivory, fontFamily: fonts.regular, fontSize: 15 }} />
              <Pressable hitSlop={10} onPress={() => { setQ(''); setSearching(false); }}>
                <X size={18} strokeWidth={1.8} color="rgba(245,241,233,0.7)" />
              </Pressable>
            </LiquidGlass>
          </Animated.View>
        )}

        {/* Filtres */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 10, paddingTop: 18 }}>
          <FilterChip label="Tendances" Icon={Flame} active={!filtering} onPress={reset} />
          <FilterChip label={country ?? 'Pays'} Icon={MapPin} caret active={!!country} onPress={() => setSheet('country')} />
          <FilterChip label={genre ?? 'Genres'} Icon={Film} caret active={!!genre} onPress={() => setSheet('genre')} />
          <FilterChip label="Premium" Icon={Crown} active={premiumOnly} onPress={() => setPremiumOnly(!premiumOnly)} />
        </ScrollView>

        {filtering ? (
          /* ── Résultats ── */
          <Animated.View entering={FadeIn.duration(300)}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: G, marginTop: 28, marginBottom: 16 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: colors.ivory }}>
                {collection === 'originals' ? 'Séries Originales' : collection === 'top' ? 'Top 10 du moment' : collection === 'love' ? 'Histoires d’amour' : `${results.length} résultat${results.length > 1 ? 's' : ''}`}
              </Text>
              <Pressable onPress={() => { tap(); reset(); }} hitSlop={10}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: colors.gold }}>Effacer</Text>
              </Pressable>
            </View>
            {results.length === 0 ? (
              <View style={{ alignItems: 'center', paddingTop: 40, paddingHorizontal: G, gap: 10 }}>
                <Search size={34} strokeWidth={1.4} color={colors.gold} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory }}>Aucune histoire trouvée</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(245,241,233,0.6)', textAlign: 'center' }}>Essayez un autre mot ou retirez un filtre.</Text>
              </View>
            ) : (
              <Animated.View layout={LinearTransition} style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: G, gap: GAP }}>
                {results.map((p) => <PosterCard key={p.id} p={p} width={gridW} height={Math.round(gridW * 1.5)} />)}
              </Animated.View>
            )}
          </Animated.View>
        ) : (
          <>
            {/* ── Reprendre la lecture ── */}
            {resume.length > 0 && (
              <>
                <SectionTitle Icon={CirclePlay} title="Reprendre la lecture" onMore={() => router.navigate('/list')} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + GAP} contentContainerStyle={{ paddingHorizontal: G, gap: GAP }}>
                  {resume.map((p) => <ResumeCard key={p.id} p={p} w={card} />)}
                </ScrollView>
              </>
            )}

            {/* ── Tendances aujourd'hui ── */}
            <SectionTitle Icon={TrendingUp} title="Tendances aujourd’hui" onMore={() => setCollection('top')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + GAP} contentContainerStyle={{ paddingHorizontal: G, gap: GAP }}>
              {ranked.slice(0, 8).map((p, i) => <TrendCard key={p.id} p={p} rank={i + 1} w={card} />)}
            </ScrollView>

            {/* ── Collections spéciales ── */}
            <SectionTitle Icon={Layers} title="Collections spéciales" />
            <View style={{ flexDirection: 'row', paddingHorizontal: G, gap: GAP }}>
              <CollectionTile label={'Séries\nOriginales'} p={ranked.filter((p) => p.original)[1] ?? ranked[1]} tint="#7A1414" w={tile} onPress={() => setCollection('originals')} />
              <CollectionTile label={'Top 10\ndu moment'} p={ranked[0]} tint="#7A5418" w={tile} onPress={() => setCollection('top')} />
              <CollectionTile label={'Histoires\nd’amour'} p={ranked.find((p) => p.genres.includes('Romance') && !p.original)} tint="#7A1838" w={tile} onPress={() => setCollection('love')} />
            </View>

            {/* ── Une rangée par genre ── */}
            {rails.map((r) => (
              <View key={r.title}>
                <SectionTitle title={r.title} onMore={() => setGenre(r.match.find((m) => genres.includes(m)) ?? r.title)} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={card + GAP} contentContainerStyle={{ paddingHorizontal: G, gap: GAP }}>
                  {r.items.map((p) => <PosterCard key={p.id} p={p} width={card} height={Math.round(card * 1.5)} r={20} />)}
                </ScrollView>
              </View>
            ))}

            {/* ── Nouveaux producteurs ── */}
            <SectionTitle Icon={Crown} title="Nouveaux producteurs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 12 }}>
              {[...new Set(productions.map((p) => p.producerId))].map((id) => producerById(id)).filter(Boolean).map((pr) => (
                <Pressable key={pr.id} onPress={() => { tap(); router.push(`/producer/${pr.id}`); }}>
                  <LiquidGlass radius={22} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingLeft: 12, paddingRight: 20 }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: pr.palette[0], alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.goldBorder }}>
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
          </>
        )}
      </ScrollView>

      {/* fondu sous la barre d'état */}
      <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.95)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 16 }} />

      {sheet === 'country' && <PickerSheet title="Pays" options={countries} value={country} onPick={setCountry} onClose={() => setSheet(null)} />}
      {sheet === 'genre' && <PickerSheet title="Genres" options={genres} value={genre} onPick={setGenre} onClose={() => setSheet(null)} />}
    </View>
  );
}
