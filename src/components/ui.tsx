import React, { ReactNode } from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, StyleProp, TextStyle, ScrollView } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, space, goldGradient } from '../theme';
import { useStore } from '../store';
import { LiquidGlass } from './LiquidGlass';

export type IconName = keyof typeof Ionicons.glyphMap;

export const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

/** Surface Liquid Glass (voir LiquidGlass.tsx) */
export function Glass({ children, style, intensity, radius: r = radius.lg }: { children?: ReactNode; style?: StyleProp<ViewStyle>; intensity?: number; radius?: number }) {
  return <LiquidGlass radius={r} style={style} level={intensity && intensity >= 60 ? 'strong' : 'regular'}>{children}</LiquidGlass>;
}

export function T({ children, style, v = 'body', numberOfLines, onPress }: { children: ReactNode; style?: StyleProp<TextStyle>; v?: 'display' | 'title' | 'h2' | 'body' | 'small' | 'label' | 'caption'; numberOfLines?: number; onPress?: () => void }) {
  return <Text numberOfLines={numberOfLines} onPress={onPress} style={[styles[v], style]}>{children}</Text>;
}

export function GoldButton({ label, icon, onPress, style, small }: { label: string; icon?: IconName; onPress: () => void; style?: StyleProp<ViewStyle>; small?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ height: small ? 38 : 50, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: small ? 16 : 26, gap: 8 }}>
        {icon && <Ionicons name={icon} size={small ? 15 : 18} color={colors.black} />}
        <Text style={{ fontFamily: fonts.semibold, color: colors.black, fontSize: small ? 13 : 15 }}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

export function GhostButton({ label, icon, onPress, style, danger }: { label: string; icon?: IconName; onPress: () => void; style?: StyleProp<ViewStyle>; danger?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }, style]}>
      <Glass radius={radius.pill} style={{ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, gap: 8, borderColor: danger ? 'rgba(224,103,95,0.4)' : colors.goldBorder }}>
        {icon && <Ionicons name={icon} size={18} color={danger ? colors.danger : colors.gold} />}
        <Text style={{ fontFamily: fonts.semibold, color: danger ? colors.danger : colors.ivory, fontSize: 15 }}>{label}</Text>
      </Glass>
    </Pressable>
  );
}

export function IconCircle({ icon, onPress, size = 46, active }: { icon: IconName; onPress: () => void; size?: number; active?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} hitSlop={8}>
      <Glass radius={size / 2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', borderColor: active ? colors.gold : colors.glassBorder }}>
        <Ionicons name={icon} size={size * 0.45} color={active ? colors.gold : colors.ivory} />
      </Glass>
    </Pressable>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}>
      {active ? (
        <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.chip}>
          {icon && <Ionicons name={icon} size={13} color={colors.black} />}
          <Text style={[styles.chipText, { color: colors.black }]}>{label}</Text>
        </LinearGradient>
      ) : (
        <Glass radius={radius.pill} style={styles.chip}>
          {icon && <Ionicons name={icon} size={13} color={colors.ivoryDim} />}
          <Text style={styles.chipText}>{label}</Text>
        </Glass>
      )}
    </Pressable>
  );
}

export function SectionHeader({ title, onMore }: { title: string; onMore?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md }}>
      <T v="h2">{title}</T>
      {onMore && (
        <Pressable onPress={onMore} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <T v="small" style={{ color: colors.ivoryDim }}>Voir tout</T>
          <Ionicons name="chevron-forward" size={14} color={colors.ivoryDim} />
        </Pressable>
      )}
    </View>
  );
}

export function Row({ icon, title, subtitle, onPress, right, danger }: { icon: IconName; title: string; subtitle?: string; onPress: () => void; right?: ReactNode; danger?: boolean }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      <Glass style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: space.md, marginBottom: space.md }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(217,183,124,0.1)' }}>
          <Ionicons name={icon} size={20} color={danger ? colors.danger : colors.gold} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="label" style={danger ? { color: colors.danger } : undefined}>{title}</T>
          {subtitle && <T v="caption" style={{ marginTop: 2 }}>{subtitle}</T>}
        </View>
        {right ?? <Ionicons name="chevron-forward" size={18} color={colors.ivoryFaint} />}
      </Glass>
    </Pressable>
  );
}

export function ProgressBar({ value, style }: { value: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ height: 3, borderRadius: 2, backgroundColor: 'rgba(245,241,233,0.15)', overflow: 'hidden' }, style]}>
      <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${Math.min(1, value) * 100}%`, height: '100%' }} />
    </View>
  );
}

/** Fond d'écran cinématographique avec halo coloré */
export function Backdrop({ tint = '#3A1A12' }: { tint?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.black }]} />
      <LinearGradient colors={[tint, 'rgba(9,9,11,0)']} style={{ height: 420 }} />
    </View>
  );
}

/** En-tête de sous-écran avec retour */
export function ScreenHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: space.xl, paddingBottom: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <IconCircle icon="chevron-back" size={40} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <View style={{ flex: 1 }}>
        <T v="title" style={{ fontSize: 24 }}>{title}</T>
        {subtitle && <T v="caption">{subtitle}</T>}
      </View>
      {right}
    </View>
  );
}

export function Screen({ children, tint, scroll = true, header }: { children: ReactNode; tint?: string; scroll?: boolean; header?: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Backdrop tint={tint} />
      {header}
      {scroll ? <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>{children}</ScrollView> : children}
    </View>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: IconName; title: string; body: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xxxl, gap: space.md }}>
      <Glass radius={40} style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={32} color={colors.gold} />
      </Glass>
      <T v="h2" style={{ textAlign: 'center' }}>{title}</T>
      <T v="small" style={{ textAlign: 'center', color: colors.ivoryDim }}>{body}</T>
      {action && <GoldButton small label={action.label} onPress={action.onPress} style={{ marginTop: space.sm }} />}
    </View>
  );
}

export function Toast() {
  const { toast } = useStore();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutUp} pointerEvents="none" style={{ position: 'absolute', top: insets.top + 8, alignSelf: 'center', zIndex: 999 }}>
      <Glass radius={radius.pill} intensity={60} style={{ paddingHorizontal: 20, paddingVertical: 12, flexDirection: 'row', gap: 8, alignItems: 'center', borderColor: colors.goldBorder }}>
        <Ionicons name="checkmark-circle" size={18} color={colors.gold} />
        <T v="label">{toast}</T>
      </Glass>
    </Animated.View>
  );
}

export const styles = StyleSheet.create({
  display: { fontFamily: fonts.display, color: colors.ivory, fontSize: 42, lineHeight: 46 },
  title: { fontFamily: fonts.displayRegular, color: colors.ivory, fontSize: 30 },
  h2: { fontFamily: fonts.semibold, color: colors.ivory, fontSize: 19, letterSpacing: -0.2 },
  body: { fontFamily: fonts.regular, color: colors.ivoryDim, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.regular, color: colors.ivory, fontSize: 13 },
  label: { fontFamily: fonts.medium, color: colors.ivory, fontSize: 15 },
  caption: { fontFamily: fonts.regular, color: colors.ivoryFaint, fontSize: 12 },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  chipText: { fontFamily: fonts.medium, color: colors.ivory, fontSize: 13 },
});
