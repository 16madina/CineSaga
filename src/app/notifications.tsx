import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, Switch, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, space } from '../theme';
import { T, Glass, Chip, Screen, ScreenHeader, EmptyState, IconName } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useStore } from '../store';

type Notif = { id: string; kind: string; title: string; body: string | null; data: any; read_at: string | null; created_at: string };
type Prefs = { episodes: boolean; creators: boolean; studio: boolean; promos: boolean };

const ICON: Record<string, IconName> = { nouvel_episode: 'play-circle-outline', nouvelle_serie: 'sparkles-outline', validation: 'checkmark-circle-outline', annonce: 'megaphone-outline' };
const PREFS: [keyof Prefs, string, string][] = [
  ['episodes', 'Nouveaux épisodes', 'Séries de Ma liste'],
  ['creators', 'Créateurs suivis', 'Leurs nouvelles séries'],
  ['studio', 'Studio', 'Validation de mes productions'],
  ['promos', 'Annonces Ciné Saga', 'Nouveautés et offres'],
];

function ago(d: string) {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.round(h / 24)} j`;
}

/** Notifications réelles du compte + réglages des alertes */
export default function Notifications() {
  const s = useStore();
  const [tab, setTab] = useState<'Alertes' | 'Réglages'>('Alertes');
  const [items, setItems] = useState<Notif[] | null>(null);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!s.userId) { setItems([]); return; }
    const [n, p] = await Promise.all([
      supabase.from('notifications').select('id, kind, title, body, data, read_at, created_at').order('created_at', { ascending: false }).limit(60),
      supabase.from('profiles').select('notif_prefs').eq('id', s.userId).maybeSingle(),
    ]);
    setItems((n.data as Notif[]) ?? []);
    setPrefs({ episodes: true, creators: true, studio: true, promos: true, ...(p.data?.notif_prefs ?? {}) });
  }, [s.userId]);

  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const open = async (n: Notif) => {
    if (!n.read_at) {
      setItems((l) => l?.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)) ?? l);
      supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id).then(() => {});
    }
    if (n.data?.url) router.push(n.data.url);
  };
  const readAll = async () => {
    const now = new Date().toISOString();
    setItems((l) => l?.map((x) => ({ ...x, read_at: x.read_at ?? now })) ?? l);
    await supabase.from('notifications').update({ read_at: now }).is('read_at', null);
  };
  const toggle = async (k: keyof Prefs, v: boolean) => {
    if (!prefs || !s.userId) return;
    const next = { ...prefs, [k]: v };
    setPrefs(next);
    const { error } = await supabase.from('profiles').update({ notif_prefs: next }).eq('id', s.userId);
    if (error) { setPrefs(prefs); s.showToast('Réglage non enregistré'); }
  };

  if (!s.loggedIn) {
    return (
      <Screen header={<ScreenHeader title="Notifications" />}>
        <EmptyState icon="notifications-outline" title="Connectez-vous" body="Recevez une alerte à chaque nouvel épisode de vos séries." action={{ label: 'Se connecter', onPress: () => router.push('/auth') }} />
      </Screen>
    );
  }

  return (
    <Screen header={<ScreenHeader title="Notifications" right={tab === 'Alertes' ? <Pressable onPress={readAll}><T v="caption" style={{ color: colors.gold }}>Tout lire</T></Pressable> : undefined} />}>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: space.xl, marginBottom: space.lg }}>
        {(['Alertes', 'Réglages'] as const).map((f) => <Chip key={f} label={f} active={tab === f} onPress={() => setTab(f)} />)}
      </View>

      {tab === 'Réglages' ? (
        <View style={{ paddingHorizontal: space.xl, gap: 10 }}>
          {!prefs ? <ActivityIndicator color={colors.gold} /> : PREFS.map(([k, t, d]) => (
            <Glass key={k} style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: 12 }}>
              <View style={{ flex: 1 }}><T v="label">{t}</T><T v="caption">{d}</T></View>
              <Switch value={prefs[k]} onValueChange={(v) => toggle(k, v)} trackColor={{ true: colors.gold, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
            </Glass>
          ))}
          <T v="caption" style={{ marginTop: space.md }}>Les alertes s’affichent sur votre téléphone si vous avez autorisé les notifications pour Ciné Saga dans les réglages de l’appareil.</T>
        </View>
      ) : items === null ? <ActivityIndicator color={colors.gold} style={{ marginTop: 30 }} /> : items.length === 0 ? (
        <EmptyState icon="notifications-off-outline" title="Aucune notification" body="Ajoutez des séries à Ma liste ou suivez des créateurs pour être prévenu des nouveautés." />
      ) : (
        <View style={{ paddingHorizontal: space.xl }}>
          <RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.gold} />
          {items.map((n) => (
            <Pressable key={n.id} onPress={() => open(n)}>
              <Glass style={{ flexDirection: 'row', padding: space.lg, gap: 12, marginBottom: 10, borderColor: n.read_at ? colors.glassBorder : colors.goldBorder }}>
                <Ionicons name={ICON[n.kind] ?? 'notifications-outline'} size={22} color={colors.gold} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <T v="label" numberOfLines={1} style={{ flex: 1 }}>{n.title}</T><T v="caption">{ago(n.created_at)}</T>
                  </View>
                  {!!n.body && <T v="small" style={{ color: colors.ivoryDim, marginTop: 3 }}>{n.body}</T>}
                </View>
                {!n.read_at && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold, marginTop: 6 }} />}
              </Glass>
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}
