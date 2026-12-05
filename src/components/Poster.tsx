import React from 'react';
import { View, Pressable, StyleSheet, Text, ViewStyle, StyleProp } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Production } from '../data';
import { posterFor } from '../posters';
import { colors, fonts, radius } from '../theme';
import { tap, IconName } from './ui';
import { GlassEdge } from './LiquidGlass';

type Variant = 'portrait' | 'landscape' | 'hero';

/**
 * Affiche d'une production.
 * - Si une affiche officielle existe (src/posters.ts) → elle est affichée telle quelle.
 *   Le titre n'est superposé que si l'image ne le contient pas déjà (hasTitle).
 * - Sinon → visuel provisoire généré aux couleurs de la production.
 */
export function PosterArt({ p, width, height, titleSize, showTitle = true, variant = 'portrait', style }: {
  p: Production; width: number | `${number}%`; height: number; titleSize?: number; showTitle?: boolean; variant?: Variant; style?: StyleProp<ViewStyle>;
}) {
  const w = typeof width === 'number' ? width : 400;
  const fs = titleSize ?? Math.max(14, Math.min(w / 6.5, height / (variant === 'landscape' ? 6.5 : 4.2)));
  const { source, hasTitle } = posterFor(p.id, variant);
  const overlayTitle = showTitle && !hasTitle;

  return (
    <View style={[{ width, height, overflow: 'hidden', backgroundColor: p.palette[2] }, style]}>
      {source ? (
        <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition={variant === 'landscape' ? 'top' : 'center'} transition={350} />
      ) : (
        <>
          <LinearGradient colors={[p.palette[0], p.palette[1], p.palette[2]]} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(217,183,124,0.28)', 'rgba(217,183,124,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.3, y: 0.6 }} style={StyleSheet.absoluteFill} />
          <Ionicons name={p.motif as IconName} size={w * 0.5} color="rgba(245,241,233,0.08)" style={{ position: 'absolute', top: height * 0.16, alignSelf: 'center' }} />
        </>
      )}
      {overlayTitle && (
        <>
          <LinearGradient colors={['rgba(9,9,11,0)', 'rgba(9,9,11,0.88)']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.5 }} />
          <View style={{ position: 'absolute', left: 12, right: 12, bottom: 14 }}>
            {p.original && <Text style={{ fontFamily: fonts.semibold, color: colors.gold, fontSize: Math.max(7, fs * 0.36), letterSpacing: 1.8, marginBottom: 3 }}>CINÉ SAGA ORIGINAL</Text>}
            <Text numberOfLines={3} style={{ fontFamily: fonts.display, color: colors.ivory, fontSize: fs, lineHeight: fs * 1.08 }}>{p.title}</Text>
          </View>
        </>
      )}
    </View>
  );
}

export function PosterCard({ p, width = 150, height = 225, badge, progress, variant = 'portrait', r = radius.lg, titleSize }: {
  p: Production; width?: number; height?: number; badge?: string; progress?: number; variant?: Variant; r?: number; titleSize?: number;
}) {
  return (
    <Pressable onPress={() => { tap(); router.push(`/series/${p.id}`); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.965 : 1 }] })}>
      <View style={{ borderRadius: r, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } }}>
        <PosterArt p={p} width={width} height={height} variant={variant} titleSize={titleSize} />
        <GlassEdge radius={r} />
        {(badge || p.free) && (
          <View style={{ position: 'absolute', top: 10, left: 10, backgroundColor: badge ? colors.gold : 'rgba(245,241,233,0.92)', borderRadius: 7, paddingHorizontal: 7, paddingVertical: 3 }}>
            <Text style={{ fontFamily: fonts.bold, fontSize: 9, letterSpacing: 0.6, color: colors.black }}>{badge ?? 'GRATUIT'}</Text>
          </View>
        )}
        {progress !== undefined && (
          <View style={{ position: 'absolute', left: 12, right: 12, bottom: 10, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)' }}>
            <View style={{ width: `${progress * 100}%`, height: 3, borderRadius: 2, backgroundColor: colors.gold }} />
          </View>
        )}
      </View>
    </Pressable>
  );
}
