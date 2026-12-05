import React, { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Tabs, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming, interpolateColor } from 'react-native-reanimated';
import { House, Compass, Clapperboard, Bookmark, CircleUser, UsersRound, LucideIcon } from 'lucide-react-native';
import { LiquidGlass, GlassEdge } from '../../components/LiquidGlass';
import { colors, fonts, goldGradient } from '../../theme';

type BottomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TABS: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: 'Accueil', Icon: House },
  discover: { label: 'Découvrir', Icon: Compass },
  creators: { label: 'Créateurs', Icon: UsersRound },
  list: { label: 'Ma liste', Icon: Bookmark },
  profile: { label: 'Profil', Icon: CircleUser },
};

const BAR_H = 70;
const SIDE = 18;

function TabItem({ name, focused, onPress }: { name: string; focused: boolean; onPress: () => void }) {
  const { label, Icon } = TABS[name];
  const p = useSharedValue(focused ? 1 : 0);
  useEffect(() => { p.value = withTiming(focused ? 1 : 0, { duration: 260 }); }, [focused]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -2 * p.value }, { scale: 1 + 0.06 * p.value }] }));
  const labelStyle = useAnimatedStyle(() => ({ color: interpolateColor(p.value, [0, 1], ['rgba(245,241,233,0.55)', colors.gold]) }));
  return (
    <Pressable onPress={onPress} style={{ flex: 1, height: BAR_H, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={iconStyle}>
        <Icon size={22} strokeWidth={focused ? 1.8 : 1.4} color={focused ? colors.gold : 'rgba(245,241,233,0.62)'} />
      </Animated.View>
      <Animated.Text style={[{ fontFamily: fonts.medium, fontSize: 10, marginTop: 4, letterSpacing: 0.2 }, labelStyle]}>{label}</Animated.Text>
    </Pressable>
  );
}

function GlassTabBar({ state }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const slot = w / state.routes.length;
  const x = useSharedValue(0);
  useEffect(() => { if (slot) x.value = withSpring(state.index * slot, { damping: 18, stiffness: 180 }); }, [state.index, slot]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: SIDE, right: SIDE, bottom: Math.max(insets.bottom - 6, 14) }}>
      <View style={{ shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 30, shadowOffset: { width: 0, height: 14 }, borderRadius: BAR_H / 2 }}>
        <LiquidGlass radius={BAR_H / 2} level="strong" style={{ height: BAR_H }}>
          <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={StyleSheet.absoluteFill} pointerEvents="none">
            {slot > 0 && (
              <Animated.View style={[{ position: 'absolute', top: 7, bottom: 7, left: 6, width: slot - 12, borderRadius: 28, backgroundColor: 'rgba(217,183,124,0.10)' }, pill]}>
                <GlassEdge radius={28} gold />
              </Animated.View>
            )}
          </View>
          <View style={{ flexDirection: 'row', height: BAR_H }}>
            {state.routes.map((route, i) => {
              if (!TABS[route.name]) return null;
              const focused = state.index === i;
              const onPress = () => {
                Haptics.selectionAsync().catch(() => {});
                if (!focused) router.navigate((route.name === 'index' ? '/' : `/${route.name}`) as any);
              };
              return <TabItem key={route.key} name={route.name} focused={focused} onPress={onPress} />;
            })}
          </View>
        </LiquidGlass>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <GlassTabBar {...p} />} screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: colors.black } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="discover" />
      <Tabs.Screen name="creators" />
      <Tabs.Screen name="list" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
