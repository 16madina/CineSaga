import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, { FadeInRight, FadeOutRight } from 'react-native-reanimated';
import { LiquidGlass } from './LiquidGlass';
import { colors, fonts } from '../theme';

const R = 14;
const C = 2 * Math.PI * R;

/**
 * Capsule « Prochain épisode » — discrète, en verre, avec compteur circulaire.
 * `remaining` = secondes restantes réelles de la vidéo (synchronisé, se fige en pause).
 */
export function NextEpisodeCapsule({ remaining, number, title, onPress }: { remaining: number; number: number; title: string; onPress: () => void }) {
  const secs = Math.max(0, Math.ceil(remaining));
  const frac = Math.max(0, Math.min(1, remaining / 10));
  return (
    <Animated.View entering={FadeInRight.duration(350)} exiting={FadeOutRight.duration(250)}>
      <Pressable onPress={onPress} hitSlop={6}>
        <LiquidGlass radius={26} level="strong" style={{ width: 196, height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 10, letterSpacing: 0.4, color: 'rgba(245,241,233,0.7)' }}>Prochain épisode</Text>
            <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ivory, marginTop: 1 }}>Ép. {number} — {title}</Text>
          </View>
          <View style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={36} height={36} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
              <Circle cx={18} cy={18} r={R} stroke="rgba(245,241,233,0.18)" strokeWidth={2.5} fill="none" />
              <Circle cx={18} cy={18} r={R} stroke={colors.gold} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeDasharray={`${C}`} strokeDashoffset={C * (1 - frac)} />
            </Svg>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.gold }}>{secs}</Text>
          </View>
        </LiquidGlass>
      </Pressable>
    </Animated.View>
  );
}
