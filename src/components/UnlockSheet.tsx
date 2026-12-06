import React from 'react';
import { Modal, View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Production, Episode } from '../data';
import { useStore } from '../store';
import { colors, space, radius, config } from '../theme';
import { T, Glass, GoldButton, GhostButton } from './ui';
import { canShowPrices, ACCOUNT_LINK_ENABLED } from '../lib/billing';

/** Interface de déblocage d'un épisode payant (simulation crédits / IAP) */
export function UnlockSheet({ p, episode, onClose, onUnlocked }: { p: Production; episode: Episode | null; onClose: () => void; onUnlocked: (e: Episode) => void }) {
  const s = useStore();
  if (!episode) return null;
  const locked = p.episodes.filter((e) => !e.free && !s.unlocked.includes(e.id));
  const fullCost = Math.round(locked.length * config.creditPerEpisode * (1 - config.seriesUnlockDiscount));
  const notEnough = () => { onClose(); router.push('/shop'); };
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={onClose} />
      <Glass radius={radius.xl} intensity={70} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.xl, paddingBottom: 44, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderColor: colors.goldBorder }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.ivoryFaint, marginBottom: space.lg }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Ionicons name="lock-closed" size={20} color={colors.gold} />
          <T v="h2">Épisode {episode.number} verrouillé</T>
        </View>
        <T v="body" style={{ marginTop: 6 }}>{p.title} — « {episode.title} »</T>
        <Glass style={{ marginTop: space.lg, padding: space.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
          <T v="label">Votre solde</T>
          <T v="label" style={{ color: colors.gold }}>{s.credits} crédits</T>
        </Glass>
        <GoldButton style={{ marginTop: space.lg }} icon="lock-open" label={`Débloquer l’épisode · ${config.creditPerEpisode} crédits`}
          onPress={() => { if (s.unlockEpisode(episode.id)) { onUnlocked(episode); onClose(); } else notEnough(); }} />
        {locked.length > 1 && (
          <GhostButton style={{ marginTop: space.md }} icon="albums-outline" label={`Toute la série · ${fullCost} crédits (−${config.seriesUnlockDiscount * 100} %)`}
            onPress={() => { if (s.unlockAll(locked.map((e) => e.id))) { onUnlocked(episode); onClose(); } else notEnough(); }} />
        )}
        {!s.premium && (canShowPrices || ACCOUNT_LINK_ENABLED) && <GhostButton style={{ marginTop: space.md }} icon={canShowPrices ? 'diamond-outline' : 'person-circle-outline'} label={canShowPrices ? 'Passer Premium' : 'Gérer mon compte'} onPress={() => { onClose(); router.push('/shop'); }} />}
        {!canShowPrices && <T v="caption" style={{ textAlign: 'center', marginTop: space.lg }}>Cet épisode est réservé aux membres.</T>}
      </Glass>
    </Modal>
  );
}
