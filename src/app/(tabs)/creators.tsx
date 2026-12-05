import React, { useMemo, useRef, useState } from 'react';
import { useCatalog } from '../../catalog';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, Pressable, Text, TextInput, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Play, Bell, Search, X, Sparkles, Flame, Star, Bookmark, MapPin, Building2, Bot, Clapperboard, LucideIcon } from 'lucide-react-native';
import { producers, productionsOf, Producer } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, Halo } from '../../components/LiquidGlass';
import { CreatorCard } from '../../components/CreatorBits';

const G = 18;
type Filter = 'pour_vous' | 'populaires' | 'nouveaux' | 'suivis' | 'pays' | 'studios' | 'ia';
const FILTERS: { key: Filter; label: string; Icon: LucideIcon }[] = [
  { key: 'pour_vous', label: 'Pour vous', Icon: Sparkles },
  { key: 'populaires', label: 'Populaires', Icon: Flame },
  { key: 'nouveaux', label: 'Nouveaux', Icon: Star },
  { key: 'suivis', label: 'Suivis', Icon: Bookmark },
  { key: 'pays', label: 'Pays', Icon: MapPin },
  { key: 'studios', label: 'Studios', Icon: Building2 },
  { key: 'ia', label: 'Créateurs IA', Icon: Bot },
];

function Chip({ label, Icon, active, onPress }: { label: string; Icon: LucideIcon; active: boolean; onPress: () => void }) {
  const inner = (
    <>
      <Icon size={16} strokeWidth={1.7} color={active ? colors.black : colors.ivory} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13.5, color: active ? colors.black : colors.ivory }}>{label}</Text>
    </>
  );
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}>
      {active ? (
        <View style={{ height: 36, borderRadius: 18, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.4, shadowRadius: 12 }}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 36, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 18 }} />
            {inner}
          </LinearGradient>
        </View>
      ) : (
        <View style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: 'rgba(217,183,124,0.35)', backgroundColor: 'rgba(25,25,31,0.55)' }}>{inner}</View>
      )}
    </Pressable>
  );
}

function Section({ title, list, width }: { title: string; list: Producer[]; width: number }) {
  if (!list.length) return null;
  return (
    <Animated.View entering={FadeInDown.duration(350)} style={{ marginTop: 30 }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 20, color: colors.ivory, letterSpacing: -0.3, paddingHorizontal: G + 4, marginBottom: 14 }}>{title}</Text>
      <View style={{ paddingHorizontal: G, gap: 14 }}>
        {list.map((pr) => <CreatorCard key={pr.id} pr={pr} width={width} />)}
      </View>
    </Animated.View>
  );
}

export default function Creators() {
  const { version: catalogVersion } = useCatalog(); // re-rendu quand le catalogue en ligne change
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const inputRef = useRef<any>(null);
  const [filter, setFilter] = useState<Filter>('pour_vous');
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');

  const all = producers.filter((p) => p && !s.blocked.includes(p.id));
  const isAI = (pr: Producer) => productionsOf(pr.id).some((p) => p.origin !== 'Traditionnelle') || /IA|AI/.test(pr.name);
  const byFollowers = [...all].sort((a, b) => b.followers - a.followers);
  const newest = [...all].sort((a, b) => a.followers - b.followers);
  const studios = all.filter((pr) => productionsOf(pr.id).length >= 2);
  const followed = all.filter((pr) => s.following.includes(pr.id));
  const countries = [...new Set(all.map((p) => p.country))].sort();

  const cardW = W - G * 2;
  const searchResults = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? all.filter((pr) => `${pr.name} ${pr.country} ${pr.bio}`.toLowerCase().includes(t)) : [];
  }, [q, all.length]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#8A5A14" size={W * 1.6} x={W * 0.85} y={W * 0.25} opacity={0.4} />
        <Halo color="#6A2A14" size={W * 1.8} x={0} y={W * 1.4} opacity={0.25} />
        <Halo color="#D9B77C" size={W * 1.3} x={W} y={W * 2.6} opacity={0.08} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 150 }}>
        {/* En-tête */}
        <View style={{ paddingHorizontal: G + 6, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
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

        <View style={{ paddingHorizontal: G + 6, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 14 }}>
            <Clapperboard size={52} strokeWidth={1.2} color={colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 36, color: colors.ivory, letterSpacing: -0.4 }}>Créateurs</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 19, color: 'rgba(245,241,233,0.65)', marginTop: 2 }}>Découvrez les talents derrière vos histoires préférées.</Text>
          </View>
        </View>

        {searching && (
          <Animated.View entering={FadeInDown.duration(250)} style={{ paddingHorizontal: G, marginTop: 16 }}>
            <LiquidGlass radius={24} level="regular" style={{ height: 48, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
              <Search size={18} strokeWidth={1.6} color={colors.gold} />
              <TextInput ref={inputRef} value={q} onChangeText={setQ} placeholder="Nom du créateur, studio, pays…" placeholderTextColor="rgba(245,241,233,0.4)"
                style={{ flex: 1, color: colors.ivory, fontFamily: fonts.regular, fontSize: 15 }} />
              <Pressable hitSlop={10} onPress={() => { setQ(''); setSearching(false); }}><X size={18} strokeWidth={1.8} color="rgba(245,241,233,0.7)" /></Pressable>
            </LiquidGlass>
          </Animated.View>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 10, paddingTop: 20 }}>
          {FILTERS.map((f) => <Chip key={f.key} label={f.label} Icon={f.Icon} active={filter === f.key} onPress={() => setFilter(f.key)} />)}
        </ScrollView>

        {q.trim() ? (
          <Section title={`${searchResults.length} créateur${searchResults.length > 1 ? 's' : ''} trouvé${searchResults.length > 1 ? 's' : ''}`} list={searchResults} width={cardW} />
        ) : (
          <Animated.View key={filter} entering={FadeIn.duration(300)}>
            {filter === 'pour_vous' && (
              <View style={{ paddingHorizontal: G, gap: 14, marginTop: 22 }}>
                {byFollowers.map((pr) => <CreatorCard key={pr.id} pr={pr} width={cardW} />)}
              </View>
            )}
            {filter === 'populaires' && <Section title="Créateurs populaires" list={byFollowers} width={cardW} />}
            {filter === 'nouveaux' && <Section title="Nouveaux talents" list={newest} width={cardW} />}
            {filter === 'studios' && <Section title="Studios" list={studios} width={cardW} />}
            {filter === 'ia' && <Section title="Créateurs IA" list={all.filter(isAI)} width={cardW} />}
            {filter === 'suivis' && (followed.length
              ? <Section title="Créateurs que vous suivez" list={followed} width={cardW} />
              : <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: 'rgba(245,241,233,0.6)', textAlign: 'center', marginTop: 60, paddingHorizontal: 40 }}>Vous ne suivez encore aucun créateur. Touchez « Suivre » pour être averti de leurs nouvelles productions.</Text>)}
            {filter === 'pays' && countries.map((c) => <Section key={c} title={`Talents · ${c}`} list={all.filter((p) => p.country === c)} width={cardW} />)}
          </Animated.View>
        )}
      </ScrollView>

      <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.95)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 16 }} />
    </View>
  );
}
