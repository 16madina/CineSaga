import { Image } from 'expo-image';
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { BadgeCheck, Plus, Check, UsersRound, Clapperboard } from 'lucide-react-native';
import { Producer, Production, productionsOf } from '../data';
import { useStore } from '../store';
import { colors, fonts, goldGradient } from '../theme';
import { tap } from './ui';
import { LiquidGlass, GlassEdge } from './LiquidGlass';
import { PosterArt } from './Poster';
import { posterFor } from '../posters';

export const fmtCount = (n: number) => n.toLocaleString('fr-FR');

/** Avatar / logo du créateur (monogramme en attendant les vraies photos) */
export function CreatorAvatar({ pr, size }: { pr: Producer; size: number }) {
  return (
    <LinearGradient colors={goldGradient} style={{ width: size, height: size, borderRadius: size / 2, padding: 2 }}>
      {pr.avatarUrl
        ? <Image source={{ uri: pr.avatarUrl }} style={{ flex: 1, borderRadius: size / 2 }} contentFit="cover" transition={250} />
        : (
          <LinearGradient colors={[pr.palette[0], '#120A06']} style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.display, fontSize: size * 0.42, color: colors.gold }}>{pr.name[0]}</Text>
          </LinearGradient>
        )}
    </LinearGradient>
  );
}

/** Bouton Suivre / Suivi : capsule contour champagne */
export function FollowButton({ pr, compact }: { pr: Producer; compact?: boolean }) {
  const s = useStore();
  const on = s.following.includes(pr.id);
  const h = compact ? 36 : 42;
  return (
    <Pressable hitSlop={6} onPress={() => { tap(); s.toggleFollow(pr.id); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={{ height: h, borderRadius: h / 2, paddingHorizontal: compact ? 16 : 20, flexDirection: 'row', alignItems: 'center', gap: 6,
        borderWidth: 1.3, borderColor: colors.gold, backgroundColor: on ? 'rgba(217,183,124,0.14)' : 'rgba(9,9,11,0.35)',
        shadowColor: colors.gold, shadowOpacity: 0.35, shadowRadius: 8 }}>
        {on ? <Check size={16} strokeWidth={2.2} color={colors.gold} /> : <Plus size={16} strokeWidth={2.2} color={colors.ivory} />}
        <Text style={{ fontFamily: fonts.semibold, fontSize: 14.5, color: on ? colors.gold : colors.ivory }}>{on ? 'Suivi' : 'Suivre'}</Text>
      </View>
    </Pressable>
  );
}

/** Vignette compacte : haut de l'affiche + titre doré en capitales */
function Thumb({ p, w, h }: { p: Production; w: number; h: number }) {
  return (
    <Pressable onPress={() => { tap(); router.push(`/series/${p.id}`); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
      <View style={{ width: w, height: h, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.anthracite }}>
        <PosterArt p={p} width={w} height={h} variant="portrait" showTitle={false} />
        {/* l'affiche porte déjà son titre ; on ne le superpose que si elle n'en a pas */}
        {!posterFor(p.id, 'portrait').hasTitle && (
          <>
            <LinearGradient colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.9)']} locations={[0.5, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <Text numberOfLines={3} style={{ position: 'absolute', left: 6, right: 6, bottom: 8, fontFamily: fonts.displayRegular, fontSize: 14, lineHeight: 16, color: '#E8C98E', textAlign: 'center', textTransform: 'uppercase' }}>{p.title}</Text>
          </>
        )}
        <GlassEdge radius={14} />
      </View>
    </Pressable>
  );
}

/** Carte créateur (maquette) : verre + contour champagne lumineux, identité, stats, 4 vignettes */
export function CreatorCard({ pr, width }: { pr: Producer; width: number }) {
  const prods = productionsOf(pr.id);
  const pad = 12;
  const gap = 8;
  const thumbW = Math.floor((width - pad * 2 - gap * 2) / 3);
  const thumbH = Math.round(thumbW * 1.42);
  const shown = prods.slice(0, 3);
  return (
    <View style={{ width, borderRadius: 26, shadowColor: colors.gold, shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 4 } }}>
      <LiquidGlass radius={26} level="regular" edge={false} style={{ padding: pad }}>
        {/* contour champagne : lumineux en haut, plus discret en bas */}
        <LinearGradient colors={['rgba(232,201,142,0.55)', 'rgba(217,183,124,0.18)', 'rgba(217,183,124,0.35)']} locations={[0, 0.55, 1]}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 26 }} />
        <View style={{ position: 'absolute', top: 1.2, left: 1.2, right: 1.2, bottom: 1.2, borderRadius: 25, backgroundColor: '#100D0C' }} />
        <LinearGradient colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0)']} locations={[0, 0.4, 1]}
          style={{ position: 'absolute', top: 1.2, left: 1.2, right: 1.2, bottom: 1.2, borderRadius: 25 }} />

        <Pressable onPress={() => { tap(); router.push(`/producer/${pr.id}`); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <CreatorAvatar pr={pr} size={78} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.ivory, flexShrink: 1 }}>{pr.name}</Text>
              {pr.verified && <BadgeCheck size={19} strokeWidth={2} color={colors.black} fill={colors.gold} />}
            </View>
            <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 13.5, color: 'rgba(245,241,233,0.72)', marginTop: 3 }}>{pr.bio}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 7 }}>
              {pr.followers > 0 && (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <UsersRound size={14} strokeWidth={1.7} color="rgba(245,241,233,0.8)" />
                    <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(245,241,233,0.8)' }}>{fmtCount(pr.followers)} abonnés</Text>
                  </View>
                  <Text style={{ color: 'rgba(245,241,233,0.3)' }}>|</Text>
                </>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Clapperboard size={14} strokeWidth={1.7} color="rgba(245,241,233,0.8)" />
                <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(245,241,233,0.8)' }}>{prods.length} production{prods.length > 1 ? 's' : ''}</Text>
              </View>
            </View>
          </View>
          <View style={{ alignSelf: 'flex-start', marginTop: 4 }}><FollowButton pr={pr} compact /></View>
        </Pressable>

        {shown.length > 0 && (
          <View style={{ flexDirection: 'row', gap, marginTop: 12 }}>
            {shown.map((p) => <Thumb key={p.id} p={p} w={thumbW} h={thumbH} />)}
          </View>
        )}
      </LiquidGlass>
    </View>
  );
}
