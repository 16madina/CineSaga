import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors, space, radius } from '../../theme';
import { T, Glass, Screen, ScreenHeader, tap } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../store';
import { useCatalog } from '../../catalog';
import { pickVideos, uploadEpisodeVideo } from '../../lib/videoUpload';

type Row = { id: string; slug: string; title: string; type: string; status: string; poster_url: string | null; channel: string; episodes: number; ready: number };

function confirm(title: string, msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${msg}`));
  return new Promise((res) => Alert.alert(title, msg, [{ text: 'Annuler', style: 'cancel', onPress: () => res(false) }, { text: 'Remplacer', style: 'destructive', onPress: () => res(true) }]));
}

/**
 * Administration › Importer des vidéos : remplace les épisodes (fictifs) d'une production par de vraies vidéos.
 * Les vidéos choisies deviennent Ép. 1, Ép. 2… dans l'ordre de sélection.
 */
export default function AdminImport() {
  const s = useStore();
  const catalog = useCatalog();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<Record<string, string>>({});

  const load = useCallback(async (sync = false) => {
    if (sync) await supabase.functions.invoke('bunny-upload', { body: { kind: 'sync' } }).catch(() => {});
    const { data, error } = await supabase.rpc('admin_all_productions');
    if (error) { s.showToast('Chargement impossible'); setRows([]); return; }
    setRows((data ?? []).map((r: any) => ({ ...r, episodes: Number(r.episodes), ready: Number(r.ready) })));
  }, [s]);

  useEffect(() => { if (!s.isAdmin) return; const t = setTimeout(() => load(true), 0); return () => clearTimeout(t); }, [s.isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (id: string, msg: string | null) => setBusy((b) => { const n = { ...b }; if (msg) n[id] = msg; else delete n[id]; return n; });

  const importFor = async (r: Row) => {
    if (busy[r.id]) return;
    const vids = await pickVideos(true);
    if (!vids.length) return;
    const ok = await confirm(`Remplacer les épisodes de « ${r.title} » ?`,
      `Les ${r.episodes} épisode(s) actuels seront supprimés et remplacés par les ${vids.length} vidéo(s) choisie(s), dans l’ordre de sélection (Ép. 1, Ép. 2…). Ils seront gratuits.`);
    if (!ok) return;
    set(r.id, 'Préparation…');
    const { data: ids, error } = await supabase.rpc('admin_replace_episodes', { p_production: r.id, p_titles: vids.map((_, i) => `Épisode ${i + 1}`), p_free: true });
    if (error || !Array.isArray(ids)) { set(r.id, null); return s.showToast('Remplacement impossible'); }
    let failed = 0;
    for (let i = 0; i < vids.length; i++) {
      try {
        set(r.id, `Envoi ép. ${i + 1}/${vids.length}… 0 %`);
        await uploadEpisodeVideo(ids[i], vids[i], vids[i].uri, (p) => set(r.id, `Envoi ép. ${i + 1}/${vids.length}… ${Math.round(p * 100)} %`));
      } catch { failed++; }
    }
    set(r.id, null);
    s.showToast(failed ? `${failed} vidéo(s) non envoyée(s)` : `« ${r.title} » : ${vids.length} vidéo(s) envoyée(s)`);
    await load();
    catalog.reload();
    // Bunny prépare les vidéos en quelques minutes : on redemande l'état
    [30, 90, 180].forEach((sec) => setTimeout(async () => { await load(true); catalog.reload(); }, sec * 1000));
  };

  if (!s.isAdmin) return <Screen header={<ScreenHeader title="Importer des vidéos" />}><T v="body" style={{ textAlign: 'center', marginTop: 40 }}>Réservé à l’administration.</T></Screen>;

  return (
    <Screen header={<ScreenHeader title="Importer des vidéos" subtitle="Remplacer les épisodes d’une production" />}>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: 40 }}>
        <T v="small" style={{ color: colors.ivoryDim, marginBottom: space.lg }}>
          Touchez « Importer », choisissez les vidéos dans l’ordre des épisodes (partie 1, puis partie 2…). Elles remplacent les épisodes actuels et sont optimisées par Bunny en quelques minutes.
        </T>
        {!rows && <ActivityIndicator color={colors.gold} />}
        {rows?.map((r) => (
          <Glass key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, marginBottom: 10 }}>
            <View style={{ width: 46, height: 69, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: '#2A1A0E' }}>
              {r.poster_url && <Image source={{ uri: r.poster_url }} style={{ width: 46, height: 69 }} contentFit="cover" />}
            </View>
            <View style={{ flex: 1 }}>
              <T v="label" numberOfLines={1}>{r.title}</T>
              <T v="caption" numberOfLines={1}>{r.channel} · {r.type === 'film' ? 'Film' : 'Série'}</T>
              <T v="caption" style={{ color: busy[r.id] ? colors.gold : r.ready > 0 && r.ready === r.episodes ? colors.success : colors.ivoryDim }}>
                {busy[r.id] ?? `${r.ready}/${r.episodes} vidéo(s) prête(s)`}
              </T>
            </View>
            {busy[r.id] ? <ActivityIndicator color={colors.gold} /> : (
              <Pressable onPress={() => { tap(); importFor(r); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: colors.goldBorder }}>
                <Ionicons name="cloud-upload-outline" size={15} color={colors.gold} />
                <T v="caption" style={{ color: colors.gold }}>Importer</T>
              </Pressable>
            )}
          </Glass>
        ))}
      </View>
    </Screen>
  );
}
