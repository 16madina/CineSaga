import React, { useEffect, useState } from 'react';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import {
  Bell, Settings, ChevronLeft, ChevronDown, ChevronRight, Play, CirclePlay, UsersRound, Film, Coins, Clapperboard, Layers, Folder, ChartNoAxesColumnIncreasing,
  Wallet, MonitorPlay, Handshake, FileText, Inbox, Headset, BookOpen, BadgeCheck, Plus, Crown, LucideIcon,
} from 'lucide-react-native';
import { Image } from 'expo-image';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, Halo } from '../../components/LiquidGlass';

// Chaîne de démonstration du compte partenaire
const G = 16;

/** Verre sombre + contour champagne (langage commun Profil / Créateurs) */
function GoldGlass({ radius, children, style, strong }: { radius: number; children: React.ReactNode; style?: any; strong?: boolean }) {
  return (
    <LiquidGlass radius={radius} level="regular" edge={false} style={style}>
      <LinearGradient colors={strong ? ['rgba(240,210,150,0.95)', 'rgba(217,183,124,0.45)', 'rgba(217,183,124,0.8)'] : ['rgba(232,201,142,0.5)', 'rgba(217,183,124,0.12)', 'rgba(217,183,124,0.3)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius }} />
      <View style={{ position: 'absolute', top: strong ? 1.5 : 1, left: strong ? 1.5 : 1, right: strong ? 1.5 : 1, bottom: strong ? 1.5 : 1, borderRadius: radius - 1, backgroundColor: strong ? '#17110A' : '#110E0D' }} />
      <LinearGradient colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 1, left: 1, right: 1, height: '55%', borderRadius: radius - 1 }} />
      {children}
    </LiquidGlass>
  );
}

/** Médaillon doré lumineux : anneau dégradé, cœur sombre, icône avec halo */
function Medallion({ Icon }: { Icon: LucideIcon }) {
  return (
    <View style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(217,183,124,0.22)', shadowColor: '#E8B86A', shadowOpacity: 0.9, shadowRadius: 12 }} />
      <LinearGradient colors={['#F5DDA8', '#B8873E', '#6E4A1C', '#D9B77C']} locations={[0, 0.4, 0.7, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ width: 46, height: 46, borderRadius: 23, padding: 1.4 }}>
        <LinearGradient colors={['#3A2814', '#120C07']} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ flex: 1, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ shadowColor: '#FFD58A', shadowOpacity: 0.95, shadowRadius: 6 }}>
            <Icon size={22} strokeWidth={1.8} color="#F2D39B" />
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}

function Tile({ Icon, label, onPress, w }: { Icon: LucideIcon; label: string; onPress: () => void; w: number }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <GoldGlass radius={20} style={{ width: w, height: Math.round(w * 1.1), alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 4 }}>
        <Medallion Icon={Icon} />
        <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontFamily: fonts.semibold, fontSize: 12, lineHeight: 15, color: colors.ivory, textAlign: 'center' }}>{label}</Text>
      </GoldGlass>
    </Pressable>
  );
}

function Stat({ Icon, n, l, sub }: { Icon: LucideIcon; n: string; l: string; sub?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 2 }}>
      <Icon size={24} strokeWidth={1.5} color={colors.gold} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.ivory, marginTop: 6 }}>{n}</Text>
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.8)', marginTop: 2 }}>
        {l}{sub ? <Text style={{ fontSize: 10 }}> {sub}</Text> : null}
      </Text>
    </View>
  );
}

export default function StudioDashboard() {
  const { width: W } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();

  // accès réservé aux partenaires actifs (contrôle serveur à prévoir en production)
  useEffect(() => { if (s.partnerStatus !== 'actif') router.replace('/studio/access'); }, [s.partnerStatus]);
  // vraies données du créateur : sa chaîne et ses productions (aucune donnée de démonstration)
  const [mine, setMine] = useState<{ slug: string; name: string; followers: number; count: number; views: number; cover: string | null } | null>(null);
  useEffect(() => {
    if (!s.userId) return;
    const t = setTimeout(async () => {
      const { data: ch } = await supabase.from('producers').select('id, slug, name, followers_count').eq('owner_id', s.userId!).order('created_at').limit(1).maybeSingle();
      if (!ch) { setMine({ slug: '', name: '', followers: 0, count: 0, views: 0, cover: null }); return; }
      const { data: ps } = await supabase.from('productions').select('views_count, banner_url, poster_url, created_at').eq('producer_id', ch.id).order('created_at', { ascending: false });
      const list = ps ?? [];
      setMine({ slug: ch.slug, name: ch.name, followers: ch.followers_count ?? 0, count: list.length,
        views: list.reduce((n, p) => n + Number(p.views_count ?? 0), 0), cover: list.find((p) => p.banner_url)?.banner_url ?? list[0]?.poster_url ?? null });
    }, 0);
    return () => clearTimeout(t);
  }, [s.userId]);
  if (s.partnerStatus !== 'actif') return <View style={{ flex: 1, backgroundColor: colors.black }} />;
  const pr = { id: mine?.slug ?? '', name: mine?.name || 'Mon studio' };
  const fmt = (n: number) => n.toLocaleString('fr-FR');
  const soon = (label: string) => s.showToast(`${label} : disponible à la prochaine étape`);
  const tileW = Math.floor((W - G * 2 - 8 * 3) / 4);
  const studioName = mine?.name || (s.displayName ? `${s.displayName.split(' ')[0]} Studios` : pr.name);
  const goChannel = () => (pr.id ? router.push(`/producer/${pr.id}`) : s.showToast('Votre chaîne apparaîtra après votre première publication'));

  const TILES: { Icon: LucideIcon; label: string; go: () => void }[] = [
    { Icon: Clapperboard, label: 'Mes\nproductions', go: () => router.push('/studio/productions') },
    { Icon: Layers, label: 'Mes\népisodes', go: () => router.push('/studio/productions') },
    { Icon: Folder, label: 'Brouillons', go: () => router.push('/studio/create') },
    { Icon: ChartNoAxesColumnIncreasing, label: 'Statistiques', go: () => soon('Statistiques détaillées') },
    { Icon: Wallet, label: 'Mon\nportefeuille', go: () => router.push('/studio/wallet') },
    { Icon: UsersRound, label: 'Ma\ncommunauté', go: goChannel },
    { Icon: MonitorPlay, label: 'Ma chaîne\npublique', go: goChannel },
    { Icon: Handshake, label: 'CinéSaga\nAcquisitions', go: () => soon('Ciné Saga Acquisitions') },
    { Icon: FileText, label: 'Mes offres\net contrats', go: () => soon('Offres et contrats') },
    { Icon: Inbox, label: 'Mes demandes', go: () => soon('Mes demandes') },
    { Icon: Headset, label: 'Assistance', go: () => router.push('/help') },
    { Icon: BookOpen, label: 'Guide Studio', go: () => router.push('/help') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#B07A22" size={W * 1.5} x={W * 0.8} y={W * 0.25} opacity={0.55} />
        <Halo color="#8A5A14" size={W * 1.4} x={W * 0.5} y={W * 0.95} opacity={0.3} />
        <Halo color="#5A3410" size={W * 1.6} x={W * 0.1} y={W * 2.2} opacity={0.25} />
        {/* clap + bobine décoratifs */}
        <View style={{ position: 'absolute', top: insets.top + 22, right: 64, opacity: 0.35, transform: [{ rotate: '-8deg' }] }}>
          <Clapperboard size={100} strokeWidth={0.9} color={colors.gold} />
        </View>
        <View style={{ position: 'absolute', top: insets.top + 96, right: 18, opacity: 0.4 }}>
          <Film size={60} strokeWidth={1} color={colors.gold} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 60 }}>
        {/* En-tête */}
        <View style={{ paddingHorizontal: G, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Pressable hitSlop={10} onPress={() => { tap(); router.canGoBack() ? router.back() : router.replace('/profile'); }} style={{ marginTop: 10 }}>
            <ChevronLeft size={28} strokeWidth={1.6} color={colors.ivory} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 10 }}>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push('/notifications'); }}>
              <Bell size={23} strokeWidth={1.5} color={colors.ivory} />
              <View style={{ position: 'absolute', top: 0, right: 1, width: 7, height: 7, borderRadius: 4, backgroundColor: '#E5484D' }} />
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push('/studio/access'); }}><Settings size={23} strokeWidth={1.5} color={colors.ivory} /></Pressable>
          </View>
        </View>
        <Animated.View entering={FadeInDown.duration(450)} style={{ marginTop: -14, marginLeft: W * 0.2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Emblem size={29} />
            <Text style={{ fontFamily: fonts.displayRegular, fontSize: 24, color: colors.ivory }}>Ciné<Text style={{ color: colors.gold }}>Saga</Text></Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 }}>
            <Clapperboard size={34} strokeWidth={1.5} color={colors.gold} />
            <Text style={{ fontFamily: fonts.bold, fontSize: 38, color: colors.ivory, letterSpacing: -0.5 }}>Studio</Text>
          </View>
          <Text style={{ fontFamily: fonts.regular, fontSize: 14.5, color: 'rgba(245,241,233,0.8)', marginTop: 2 }}>Espace créateur & producteur</Text>
        </Animated.View>

        {/* Identité */}
        <View style={{ paddingHorizontal: G, marginTop: 18 }}>
          <Pressable onPress={() => { tap(); goChannel(); }}>
            <GoldGlass radius={30} style={{ height: 76, flexDirection: 'row', alignItems: 'center', paddingLeft: 92, paddingRight: 16 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 19, color: colors.ivory, flexShrink: 1 }}>{studioName}</Text>
                  <BadgeCheck size={19} strokeWidth={2} color={colors.black} fill={colors.gold} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 5 }}>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 13.5, color: 'rgba(245,241,233,0.8)' }}>Créateur partenaire</Text>
                  <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#4CC27A', backgroundColor: 'rgba(76,194,122,0.12)' }}>
                    <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#4CC27A' }} />
                    <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: '#7FE0A4' }}>Actif</Text>
                  </View>
                </View>
              </View>
            </GoldGlass>
          </Pressable>
          <View pointerEvents="none" style={{ position: 'absolute', left: G + 8, top: -10, shadowColor: colors.gold, shadowOpacity: 0.6, shadowRadius: 14 }}>
            <LinearGradient colors={goldGradient} style={{ width: 84, height: 84, borderRadius: 42, padding: 2.5 }}>
              <LinearGradient colors={['#5A3418', '#1A0E08']} style={{ flex: 1, borderRadius: 42, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 36, color: colors.gold }}>{studioName[0]}</Text>
              </LinearGradient>
            </LinearGradient>
          </View>
        </View>

        {/* Statistiques */}
        <View style={{ paddingHorizontal: G, marginTop: 16, shadowColor: colors.gold, shadowOpacity: 0.35, shadowRadius: 16 }}>
          <GoldGlass radius={26} strong style={{ paddingVertical: 16, flexDirection: 'row', alignItems: 'center' }}>
            <Stat Icon={CirclePlay} n={mine ? fmt(mine.views) : '…'} l="Vues" />
            <View style={{ width: 1, height: 54, backgroundColor: 'rgba(217,183,124,0.3)' }} />
            <Stat Icon={UsersRound} n={mine ? fmt(mine.followers) : '…'} l="Abonnés" />
            <View style={{ width: 1, height: 54, backgroundColor: 'rgba(217,183,124,0.3)' }} />
            <Stat Icon={Film} n={mine ? String(mine.count) : '…'} l="Productions" />
            <View style={{ width: 1, height: 54, backgroundColor: 'rgba(217,183,124,0.3)' }} />
            <View style={{ flex: 1.5 }}><Stat Icon={Coins} n="0 $" l="Revenus" sub="(paiements à venir)" /></View>
          </GoldGlass>
        </View>

        {/* Créer une production */}
        <Pressable onPress={() => { tap(); router.push('/studio/create'); }} style={({ pressed }) => ({ alignSelf: 'center', marginTop: 20, transform: [{ scale: pressed ? 0.97 : 1 }], shadowColor: colors.gold, shadowOpacity: 0.55, shadowRadius: 18 })}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: W * 0.7, height: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, overflow: 'hidden' }}>
            <LinearGradient colors={['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 27 }} />
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center' }}>
              <Plus size={16} strokeWidth={2.6} color={colors.gold} />
            </View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.black }}>Créer une production</Text>
            <ChevronDown size={20} strokeWidth={2} color={colors.black} />
          </LinearGradient>
        </Pressable>

        {/* Tuiles */}
        <View style={{ paddingHorizontal: G, marginTop: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TILES.map((t) => <Tile key={t.label} Icon={t.Icon} label={t.label} onPress={t.go} w={tileW} />)}
        </View>

        {/* Ciné Saga Acquisitions : bannière premium */}
        <Pressable onPress={() => { tap(); soon('Ciné Saga Acquisitions'); }} style={({ pressed }) => ({ paddingHorizontal: G, marginTop: 20, transform: [{ scale: pressed ? 0.98 : 1 }], shadowColor: colors.gold, shadowOpacity: 0.45, shadowRadius: 20 })}>
          <LinearGradient colors={['#F5DDA8', '#9C7436', '#5A3E18', '#D9B77C']} locations={[0, 0.35, 0.65, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 26, padding: 1.5 }}>
            <View style={{ borderRadius: 24.5, overflow: 'hidden', backgroundColor: '#0E0A07', height: 184 }}>
              {mine?.cover && (
                <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '62%' }}>
                  <Image source={{ uri: mine.cover }} style={{ width: W * 0.6, height: 184 }} contentFit="cover" />
                </View>
              )}
              <LinearGradient colors={['rgba(14,10,7,0.1)', 'rgba(14,10,7,0.75)', '#0E0A07']} locations={[0, 0.42, 0.62]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(217,183,124,0.28)', 'rgba(217,183,124,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.4, y: 0.8 }} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 60 }} />
              <View style={{ position: 'absolute', right: 16, top: 18, left: '40%' }}>
                <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ alignSelf: 'flex-start', height: 24, borderRadius: 12, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Handshake size={13} strokeWidth={2} color={colors.black} />
                  <Text style={{ fontFamily: fonts.bold, fontSize: 11.5, color: colors.black }}>CinéSaga Acquisitions</Text>
                </LinearGradient>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26, color: colors.ivory, marginTop: 10 }}>Proposez vos films{'\n'}<Text style={{ color: colors.gold }}>et séries</Text></Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: 'rgba(245,241,233,0.78)', marginTop: 6, paddingRight: 44 }}>Vendez votre production ou répondez à nos appels à productions.</Text>
              </View>
              <View style={{ position: 'absolute', right: 14, bottom: 14, shadowColor: colors.gold, shadowOpacity: 0.9, shadowRadius: 12 }}>
                <LinearGradient colors={goldGradient} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
                  <ChevronRight size={21} strokeWidth={2.4} color={colors.black} />
                </LinearGradient>
              </View>
            </View>
          </LinearGradient>
        </Pressable>
      </ScrollView>
    </View>
  );
}
