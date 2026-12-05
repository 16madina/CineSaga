import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { notifications } from '../data';
import { colors, space } from '../theme';
import { T, Glass, Chip, Screen, ScreenHeader, EmptyState, IconName } from '../components/ui';

const TARGET: Record<string, string> = {
  n1: '/series/deuxieme-epouse', n2: '/series/mariage-interdit', n3: '/series/revanche-aicha', n4: '/list',
  n5: '/studio/productions', n6: '/studio/wallet', n7: '/studio/wallet',
};

export default function Notifications() {
  const [filter, setFilter] = useState<'Tout' | 'Spectateur' | 'Studio'>('Tout');
  const [read, setRead] = useState<string[]>([]);
  const items = notifications.filter((n) => filter === 'Tout' || n.group === filter);
  return (
    <Screen header={<ScreenHeader title="Notifications" right={<Pressable onPress={() => setRead(notifications.map((n) => n.id))}><T v="caption" style={{ color: colors.gold }}>Tout lire</T></Pressable>} />}>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: space.xl, marginBottom: space.lg }}>
        {(['Tout', 'Spectateur', 'Studio'] as const).map((f) => <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />)}
      </View>
      {items.length === 0 ? <EmptyState icon="notifications-off-outline" title="Aucune notification" body="Vous êtes à jour." /> : (
        <View style={{ paddingHorizontal: space.xl }}>
          {items.map((n, i) => {
            const unread = !read.includes(n.id);
            return (
              <Animated.View key={n.id} entering={FadeInDown.delay(i * 40)}>
                <Pressable onPress={() => { setRead([...read, n.id]); router.push(TARGET[n.id] as any); }}>
                  <Glass style={{ flexDirection: 'row', padding: space.lg, gap: 12, marginBottom: 10, borderColor: unread ? colors.goldBorder : colors.glassBorder }}>
                    <Ionicons name={n.icon as IconName} size={22} color={colors.gold} />
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <T v="label">{n.title}</T><T v="caption">{n.time}</T>
                      </View>
                      <T v="small" style={{ color: colors.ivoryDim, marginTop: 3 }}>{n.body}</T>
                    </View>
                    {unread && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold, marginTop: 6 }} />}
                  </Glass>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
