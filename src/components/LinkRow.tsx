import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ChevronRight, LucideIcon } from 'lucide-react-native';
import { colors, fonts } from '../theme';
import { tap } from './ui';

/** Ligne de réglage simple (pages Mon compte / À propos) */
export function LinkRow({ Icon, t, d, onPress, danger }: { Icon: LucideIcon; t: string; d?: string; onPress: () => void; danger?: boolean }) {
  const c = danger ? '#E5484D' : colors.gold;
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      <View style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 18, borderWidth: 1,
        borderColor: danger ? 'rgba(229,72,77,0.4)' : 'rgba(217,183,124,0.25)', backgroundColor: 'rgba(25,25,31,0.6)', marginTop: 9 }}>
        <Icon size={23} strokeWidth={1.5} color={c} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15.5, color: danger ? c : colors.ivory }}>{t}</Text>
          {!!d && <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.6)', marginTop: 2 }}>{d}</Text>}
        </View>
        <ChevronRight size={20} strokeWidth={1.6} color="rgba(245,241,233,0.6)" />
      </View>
    </Pressable>
  );
}
