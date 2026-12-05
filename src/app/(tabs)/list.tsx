import React, { useMemo, useState } from 'react';
import { useCatalog } from '../../catalog';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, Pressable, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';
import { Play, Bell, Search, SlidersHorizontal, Pencil, Check, Bookmark, Film, Clapperboard, Download, X, Trash2, LucideIcon } from 'lucide-react-native';
import { productions, Production } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, GlassEdge, Halo } from '../../components/LiquidGlass';
import { PosterArt } from '../../components/Poster';

const G = 20;
const GAP = 14;
type Tab = 'tout' | 'series' | 'films' | 'telecharges';

function TabChip({ label, Icon, active, onPress }: { label: string; Icon: LucideIcon; active: boolean; onPress: () => void }) {
  const inner = (
    <>
      <Icon size={16} strokeWidth={1.7} color={active ? colors.black : colors.ivory} />
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13.5, color: active ? colors.black : colors.ivory }}>{label}</Text>
    </>
  );
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}>
      {active ? (
        <View style={{ height: 40, borderRadius: 20, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.4, shadowRadius: 12 }}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 40, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 20 }} />
            {inner}
          </LinearGradient>
        </View>
      ) : (
        <LiquidGlass radius={20} level="subtle" style={{ height: 40, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 7 }}>{inner}</LiquidGlass>
      )}
    </Pressable>
  );
}

function IconBtn({ Icon, onPress, active }: { Icon: LucideIcon; onPress: () => void; active?: boolean }) {
  return (
    <Pressable hitSlop={10} onPress={() => { tap(); onPress(); }}>
      <Icon size={23} strokeWidth={1.5} color={active ? colors.gold : colors.ivory} />
    </Pressable>
  );
}

/** Carte de la liste : haut de l'affiche + titre, signet doré, infos et bouton lecture */
function ListCard({ p, w, subtitle, editing, onRemove, downloaded }: { p: Production; w: number; subtitle: string; editing: boolean; onRemove: () => void; downloaded?: boolean }) {
  const h = Math.round(w * 0.82);
  return (
    <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(200)} layout={LinearTransition} style={{ width: w }}>
      <Pressable onPress={() => { tap(); editing ? onRemove() : router.push(`/series/${p.id}`); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <View style={{ width: w, height: h, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.anthracite }}>
          <PosterArt p={p} width={w} height={h} variant="landscape" showTitle={false} />
          <LinearGradient colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.35)', 'rgba(9,9,11,0.9)']} locations={[0.3, 0.6, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: 'absolute', left: 10, right: 10, bottom: 12, alignItems: 'center' }}>
            {p.original && <Text style={{ fontFamily: fonts.semibold, fontSize: 8, letterSpacing: 1.6, color: 'rgba(245,241,233,0.8)', marginBottom: 2 }}>CINÉ SAGA ORIGINAL</Text>}
            <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 24, color: colors.gold, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 8 }}>{p.title}</Text>
          </View>
          {/* signet ou suppression */}
          <View style={{ position: 'absolute', top: 10, right: 10 }}>
            {editing ? (
              <Animated.View entering={ZoomIn.duration(200)}>
                <LiquidGlass radius={15} level="strong" style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
                  <View><X size={16} strokeWidth={2.2} color={colors.ivory} /></View>
                </LiquidGlass>
              </Animated.View>
            ) : (
              downloaded
                ? <LiquidGlass radius={15} level="strong" style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}><View><Download size={16} strokeWidth={2} color={colors.gold} /></View></LiquidGlass>
                : <Bookmark size={24} strokeWidth={1.5} color={colors.gold} fill={colors.gold} />
            )}
          </View>
          <GlassEdge radius={18} />
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 14.5, color: colors.ivory }}>{p.title}</Text>
          <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.55)', marginTop: 2 }}>{subtitle}</Text>
        </View>
        <Pressable hitSlop={8} onPress={() => { tap(); router.push(`/player/${p.id}`); }}>
          <View style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1.8, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center' }}>
            <Play size={15} color={colors.gold} fill={colors.gold} style={{ marginLeft: 2 }} />
          </View>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const duration = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`);

export default function MyList() {
  const { version: catalogVersion } = useCatalog(); // re-rendu quand le catalogue en ligne change
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('tout');
  const [sortAZ, setSortAZ] = useState(false);
  const [editing, setEditing] = useState(false);

  const saved = useMemo(() => s.myList.map((id) => productions.find((p) => p.id === id)).filter(Boolean) as Production[], [s.myList, productions.length, catalogVersion]);
  const series = saved.filter((p) => p.type !== 'Film');
  const films = saved.filter((p) => p.type === 'Film');
  const downloaded = productions.filter((p) => p.episodes.some((e) => s.downloads.includes(e.id)));

  let items = tab === 'series' ? series : tab === 'films' ? films : tab === 'telecharges' ? downloaded : saved;
  if (sortAZ) items = [...items].sort((a, b) => a.title.localeCompare(b.title));

  const subtitle = (p: Production) => {
    if (tab === 'telecharges') {
      const n = p.episodes.filter((e) => s.downloads.includes(e.id)).length;
      return `${n} épisode${n > 1 ? 's' : ''} • ${n * 180} Mo`;
    }
    return p.type === 'Film' ? `Film • ${duration(p.episodes[0]?.duration ?? 0)}` : `${p.type} • ${p.episodes.length} épisodes`;
  };
  const remove = (p: Production) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (tab === 'telecharges') p.episodes.filter((e) => s.downloads.includes(e.id)).forEach((e) => s.toggleDownload(e.id));
    else s.toggleList(p.id);
  };

  const cardW = Math.floor((W - G * 2 - GAP) / 2);
  const empty = {
    tout: ['Votre liste est vide', 'Touchez + sur une série pour la retrouver ici.'],
    series: ['Aucune série enregistrée', 'Ajoutez des séries depuis l’Accueil ou Découvrir.'],
    films: ['Aucun film enregistré', 'Ajoutez des films pour les regarder plus tard.'],
    telecharges: ['Aucun téléchargement', 'Téléchargez des épisodes depuis la fiche d’une série pour les regarder hors connexion.'],
  }[tab];

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#6A2A14" size={W * 2} x={W * 0.9} y={0} opacity={0.45} />
        <Halo color="#D9B77C" size={W * 1.4} x={0} y={W * 1.8} opacity={0.07} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 150 }}>
        {/* En-tête */}
        <View style={{ paddingHorizontal: G + 4, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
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
            <IconBtn Icon={Search} onPress={() => router.navigate('/discover')} />
          </View>
        </View>

        <View style={{ paddingHorizontal: G + 4, marginTop: 10, flexDirection: 'row', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 34, color: colors.ivory, letterSpacing: -0.6 }}>Ma liste</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: 'rgba(245,241,233,0.6)', marginTop: 2 }}>Vos films et séries à regarder plus tard</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 22, paddingTop: 12 }}>
            <IconBtn Icon={SlidersHorizontal} active={sortAZ} onPress={() => { setSortAZ(!sortAZ); s.showToast(sortAZ ? 'Tri : plus récents' : 'Tri : de A à Z'); }} />
            <IconBtn Icon={editing ? Check : Pencil} active={editing} onPress={() => setEditing(!editing)} />
          </View>
        </View>

        {/* Onglets */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: G, gap: 10, paddingTop: 20, paddingBottom: 6 }}>
          <TabChip label={`Tout (${saved.length})`} Icon={Bookmark} active={tab === 'tout'} onPress={() => setTab('tout')} />
          <TabChip label={`Séries (${series.length})`} Icon={Film} active={tab === 'series'} onPress={() => setTab('series')} />
          <TabChip label={`Films (${films.length})`} Icon={Clapperboard} active={tab === 'films'} onPress={() => setTab('films')} />
          <TabChip label={`Téléchargés (${downloaded.length})`} Icon={Download} active={tab === 'telecharges'} onPress={() => setTab('telecharges')} />
        </ScrollView>

        {editing && items.length > 0 && (
          <Animated.View entering={FadeIn} style={{ paddingHorizontal: G + 4, marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Trash2 size={15} strokeWidth={1.7} color={colors.gold} />
            <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.7)' }}>
              Touchez une affiche pour la {tab === 'telecharges' ? 'supprimer des téléchargements' : 'retirer de votre liste'}.
            </Text>
          </Animated.View>
        )}

        {/* Grille */}
        {items.length === 0 ? (
          <View style={{ alignItems: 'center', paddingTop: 70, paddingHorizontal: 40, gap: 12 }}>
            <LiquidGlass radius={36} style={{ width: 72, height: 72, alignItems: 'center', justifyContent: 'center' }}>
              <View>{tab === 'telecharges' ? <Download size={28} strokeWidth={1.5} color={colors.gold} /> : <Bookmark size={28} strokeWidth={1.5} color={colors.gold} />}</View>
            </LiquidGlass>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory, textAlign: 'center' }}>{empty[0]}</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: 'rgba(245,241,233,0.6)', textAlign: 'center' }}>{empty[1]}</Text>
            <Pressable onPress={() => { tap(); router.navigate('/discover'); }} style={{ marginTop: 8 }}>
              <View style={{ height: 44, borderRadius: 22, overflow: 'hidden' }}>
                <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 44, paddingHorizontal: 22, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.black }}>Explorer le catalogue</Text>
                </LinearGradient>
              </View>
            </Pressable>
          </View>
        ) : (
          <Animated.View layout={LinearTransition} style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: G, columnGap: GAP, rowGap: 24, marginTop: 20 }}>
            {items.map((p) => <ListCard key={p.id} p={p} w={cardW} subtitle={subtitle(p)} editing={editing} onRemove={() => remove(p)} downloaded={tab === 'telecharges'} />)}
          </Animated.View>
        )}
      </ScrollView>

      <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.95)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 16 }} />
    </View>
  );
}
