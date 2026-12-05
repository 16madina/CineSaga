import React, { ReactNode } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, LucideIcon } from 'lucide-react-native';
import { colors, fonts, goldGradient } from '../theme';
import { tap } from './ui';
import { LiquidGlass, GlassEdge } from './LiquidGlass';

/** Bouton principal doré */
export function GoldCTA({ label, Icon, onPress, disabled, style }: { label: string; Icon?: LucideIcon; onPress: () => void; disabled?: boolean; style?: any }) {
  return (
    <Pressable disabled={disabled} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [{ opacity: disabled ? 0.45 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      <View style={{ height: 52, borderRadius: 26, overflow: 'hidden', shadowColor: colors.gold, shadowOpacity: 0.3, shadowRadius: 14 }}>
        <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <LinearGradient colors={['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 26 }} />
          {Icon && <Icon size={18} strokeWidth={2} color={colors.black} />}
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15.5, color: colors.black }}>{label}</Text>
        </LinearGradient>
        <GlassEdge radius={26} />
      </View>
    </Pressable>
  );
}

/** Bouton secondaire en verre */
export function GlassCTA({ label, Icon, onPress, style }: { label: string; Icon?: LucideIcon; onPress: () => void; style?: any }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.97 : 1 }] }, style]}>
      <LiquidGlass radius={26} level="regular" style={{ height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {Icon && <View><Icon size={18} strokeWidth={1.7} color={colors.gold} /></View>}
        <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory }}>{label}</Text>
        <GlassEdge radius={26} gold />
      </LiquidGlass>
    </Pressable>
  );
}

/** En-tête de sous-page du Studio */
export function StudioHeader({ title, subtitle, right, onBack }: { title: string; subtitle?: string; right?: ReactNode; onBack?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 18, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable hitSlop={8} onPress={() => { tap(); onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/profile'); }}>
        <LiquidGlass radius={21} level="regular" style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}>
          <View><ChevronLeft size={22} strokeWidth={1.6} color={colors.ivory} /></View>
        </LiquidGlass>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ivory }}>{title}</Text>
        {subtitle && <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.6)' }}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Champ de formulaire en verre */
export function Field({ label, value, onChange, placeholder, multiline, keyboardType, autoCapitalize }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; keyboardType?: any; autoCapitalize?: any;
}) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.7)', marginBottom: 8 }}>{label}</Text>
      <LiquidGlass radius={16} level="subtle" style={{ paddingHorizontal: 16, paddingVertical: multiline ? 12 : 0 }}>
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="rgba(245,241,233,0.35)" multiline={multiline}
          keyboardType={keyboardType} autoCapitalize={autoCapitalize}
          style={{ color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, minHeight: multiline ? 96 : 50, textAlignVertical: multiline ? 'top' : 'center' }} />
      </LiquidGlass>
    </View>
  );
}

/** Puce sélectionnable */
export function Pick({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }}>
      {on ? (
        <View style={{ height: 38, borderRadius: 19, overflow: 'hidden' }}>
          <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 38, paddingHorizontal: 16, justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13.5, color: colors.black }}>{label}</Text>
          </LinearGradient>
        </View>
      ) : (
        <LiquidGlass radius={19} level="subtle" style={{ height: 38, paddingHorizontal: 16, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 13.5, color: colors.ivory }}>{label}</Text>
        </LiquidGlass>
      )}
    </Pressable>
  );
}
