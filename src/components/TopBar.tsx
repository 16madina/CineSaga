import React from 'react';
import { Emblem } from './Emblem';
import { View, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, goldGradient } from '../theme';
import { tap } from './ui';
import { Image } from 'expo-image';
import { useStore } from '../store';

export function Brand() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Emblem size={30} />
      <Text style={{ fontFamily: fonts.displayRegular, fontSize: 24, color: colors.ivory }}>
        Ciné <Text style={{ color: colors.gold }}>Saga</Text>
      </Text>
    </View>
  );
}

export function Avatar({ size = 34, onPress }: { size?: number; onPress?: () => void }) {
  const s = useStore();
  const initial = (s.loggedIn && s.displayName ? s.displayName : 'C')[0].toUpperCase();
  const inner = (
    <LinearGradient colors={goldGradient} style={{ width: size, height: size, borderRadius: size / 2, padding: 1.5 }}>
      {s.avatarUrl
        ? <Image source={{ uri: s.avatarUrl }} style={{ flex: 1, borderRadius: size }} contentFit="cover" />
        : (
          <View style={{ flex: 1, borderRadius: size, backgroundColor: '#3A2418', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.display, color: colors.gold, fontSize: size * 0.42 }}>{initial}</Text>
          </View>
        )}
    </LinearGradient>
  );
  return onPress ? <Pressable onPress={onPress}>{inner}</Pressable> : inner;
}

export function TopBar() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Brand />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
        <Pressable hitSlop={8} onPress={() => { tap(); router.navigate('/discover'); }}>
          <Ionicons name="search" size={22} color={colors.ivory} />
        </Pressable>
        <Pressable hitSlop={8} onPress={() => { tap(); router.push('/notifications'); }}>
          <Ionicons name="notifications-outline" size={22} color={colors.ivory} />
          <View style={{ position: 'absolute', top: 0, right: 1, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold }} />
        </Pressable>
        <Avatar onPress={() => router.navigate('/profile')} />
      </View>
    </View>
  );
}
