import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Circle } from 'react-native-svg';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';

/**
 * Liquid Glass — 4 couches :
 * 1. flou réel de l'arrière-plan (BlurView)
 * 2. voile teinté très léger
 * 3. reflet spéculaire en haut (dégradé blanc → transparent)
 * 4. contour lumineux fin (plus brillant en haut, s'éteint en bas)
 */
export type GlassLevel = 'subtle' | 'regular' | 'strong';
const LEVELS: Record<GlassLevel, { blur: number; fill: string; sheen: number }> = {
  subtle: { blur: 24, fill: 'rgba(255,255,255,0.035)', sheen: 0.07 },
  regular: { blur: 40, fill: 'rgba(28,26,32,0.28)', sheen: 0.11 },
  strong: { blur: 70, fill: 'rgba(18,17,22,0.45)', sheen: 0.14 },
};

export function LiquidGlass({ children, style, radius = 24, level = 'regular', tint, edge = true }: {
  children?: ReactNode; style?: StyleProp<ViewStyle>; radius?: number; level?: GlassLevel; tint?: string; edge?: boolean;
}) {
  const L = LEVELS[level];
  // web : les couches de verre passent derrière le contenu (sinon elles recouvrent et bloquent les champs de saisie)
  const under = Platform.OS === 'web' ? ({ zIndex: -1 } as const) : null;
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, Platform.OS === 'web' && ({ isolation: 'isolate' } as any), style]}>
      <BlurView intensity={L.blur} tint="dark" experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined} style={[StyleSheet.absoluteFill, under]} pointerEvents="none" />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, under, { backgroundColor: tint ?? L.fill }]} />
      <LinearGradient
        colors={[`rgba(255,255,255,${L.sheen})`, 'rgba(255,255,255,0.015)', 'rgba(255,255,255,0)']}
        locations={[0, 0.45, 1]}
        style={[StyleSheet.absoluteFill, under]}
        pointerEvents="none"
      />
      {edge && <GlassEdge radius={radius} />}
      {children}
    </View>
  );
}

/** Contour fin : lumineux en haut, presque invisible en bas */
export function GlassEdge({ radius, gold }: { radius: number; gold?: boolean }) {
  const c = gold ? '217,183,124' : '255,255,255';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
      borderRadius: radius, borderWidth: 1,
      borderTopColor: `rgba(${c},0.32)`, borderLeftColor: `rgba(${c},0.14)`,
      borderRightColor: `rgba(${c},0.10)`, borderBottomColor: `rgba(${c},0.05)`,
    }]} />
  );
}

/** Halo lumineux diffus (dégradé radial SVG) */
export function Halo({ color, size, x, y, opacity = 0.55 }: { color: string; size: number; x: number; y: number; opacity?: number }) {
  return (
    <Svg width={size} height={size} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2 }} pointerEvents="none">
      <Defs>
        <RadialGradient id={`h${color.replace('#', '')}${size}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.45" stopColor={color} stopOpacity={opacity * 0.35} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#h${color.replace('#', '')}${size})`} />
    </Svg>
  );
}

/** Fond d'ambiance cinématographique : halos aux couleurs de l'affiche active + grain doré */
export function AmbientBackground({ palette, width, height }: { palette: [string, string, string]; width: number; height: number }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#09090B' }]} />
      <Animated.View key={palette[0]} entering={undefined} style={StyleSheet.absoluteFill}>
        <Halo color={palette[0]} size={width * 1.8} x={width * 0.15} y={height * 0.55} opacity={0.5} />
        <Halo color="#D9B77C" size={width * 1.3} x={width * 1.05} y={height * 0.95} opacity={0.12} />
        <Halo color={palette[0]} size={width * 1.6} x={width * 0.9} y={height * 1.6} opacity={0.35} />
        <Halo color="#3A2A6A" size={width * 1.4} x={0} y={height * 2.3} opacity={0.22} />
        <Halo color="#D9B77C" size={width * 1.2} x={width * 0.8} y={height * 3.1} opacity={0.1} />
      </Animated.View>
    </View>
  );
}

export function FadeSwap({ visible, children, style }: { visible: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useAnimatedStyle(() => ({ opacity: withTiming(visible ? 1 : 0, { duration: 500 }) }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s, style]}>{children}</Animated.View>;
}
