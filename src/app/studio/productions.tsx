import React, { useCallback, useEffect, useState } from 'react';
import { View, Pressable, ActivityIndicator, RefreshControl, ScrollView, TextInput } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors, space, radius, fonts } from '../../theme';
import { T, Glass, GoldButton, Screen, ScreenHeader, tap } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../store';
import { useCatalog } from '../../catalog';
import { pickVideos, pickImage, uploadImage, compressVideo, uploadEpisodeVideo, uploadTrailer } from '../../lib/videoUpload';

type Ep = { id: string; number: number; title: string; status: 'import' | 'encodage' | 'pret' | 'erreur'; video_asset_id: string | null; duration_sec: number };
type Prod = {
  id: string; slug: string; title: string; type: string; status: string; poster_url: string | null;
  producer_id: string; synopsis: string | null; banner_url: string | null; poster_has_title: boolean;
  trailer_asset_id: string | null; trailer_playback_id: string | null; created_at: string; episodes: Ep[];
};

const PROD_STATUS: Record<string, [string, string]> = {
  brouillon: ['Brouillon', colors.ivoryDim], soumise: ['En validation', colors.gold], publiee: ['En ligne', colors.success],
  refusee: ['Refusée', colors.danger], programmee: ['Programmée', colors.gold],
};
const EP_STATUS: Record<Ep['status'], [string, string]> = {
  import: ['Vidéo manquante', colors.danger], encodage: ['Optimisation…', colors.gold], pret: ['Prête', colors.success], erreur: ['Erreur Bunny', colors.danger],
};
const TYPE: Record<string, string> = { film: 'Film', serie: 'Série', mini_serie: 'Mini-série' };

/** Mes productions : les vraies productions du créateur, l'état de chaque vidéo, et le renvoi d'une vidéo manquante */
export default function MyProductions() {
  const s = useStore();
  const catalog = useCatalog(); // rechargé après chaque modification : accueil, fiche et lecteur se mettent à jour
  const [list, setList] = useState<Prod[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<Record<string, string>>({}); // id épisode / bande-annonce → progression affichée
  const [refreshing, setRefreshing] = useState(false);
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null); // renommage d'un épisode

  /** Enregistre le nouveau titre d'un épisode */
  const saveTitle = async () => {
    if (!edit) return;
    const title = edit.text.trim();
    if (!title) return s.showToast('Le titre ne peut pas être vide');
    const { error } = await supabase.from('episodes').update({ title }).eq('id', edit.id);
    if (error) return s.showToast('Renommage impossible');
    setList((l) => l?.map((p) => ({ ...p, episodes: p.episodes.map((e) => (e.id === edit.id ? { ...e, title } : e)) })) ?? null);
    setEdit(null);
    s.showToast('Épisode renommé');
    catalog.reload();
  };

  /* ── infos de la série : titre, résumé, affiche, bannière (modifiables même après publication) ── */
  const [pedit, setPedit] = useState<{ id: string; field: 'title' | 'synopsis'; text: string } | null>(null);
  const patchProd = (id: string, patch: Partial<Prod>) => setList((l) => l?.map((p) => (p.id === id ? { ...p, ...patch } : p)) ?? null);
  const updateProd = async (id: string, patch: Record<string, unknown>) => {
    const { error } = await supabase.rpc('studio_update_production', { p_id: id, p: patch });
    if (error) { s.showToast(/vide/.test(error.message) ? 'Le titre ne peut pas être vide' : 'Modification impossible'); return false; }
    patchProd(id, patch as Partial<Prod>);
    catalog.reload();
    return true;
  };
  const saveProdText = async () => {
    if (!pedit) return;
    const text = pedit.text.trim();
    if (pedit.field === 'title' && !text) return s.showToast('Le titre ne peut pas être vide');
    if (await updateProd(pedit.id, { [pedit.field]: text })) { setPedit(null); s.showToast(pedit.field === 'title' ? 'Titre modifié' : 'Résumé modifié'); }
  };
  const changeImage = async (p: Prod, kind: 'poster' | 'banner') => {
    const img = await pickImage(kind === 'poster' ? [2, 3] : [16, 9]);
    if (!img) return;
    setBusy((b) => ({ ...b, [`${kind}-${p.id}`]: 'Envoi…' }));
    try {
      const url = await uploadImage(p.producer_id, p.id, kind, img);
      if (await updateProd(p.id, { [`${kind}_url`]: url })) s.showToast(kind === 'poster' ? 'Affiche mise à jour' : 'Bannière mise à jour');
    } catch { s.showToast('Envoi de l’image impossible'); }
    setBusy((b) => { const n = { ...b }; delete n[`${kind}-${p.id}`]; return n; });
  };

  const load = useCallback(async (sync = false) => {
    if (sync) await supabase.functions.invoke('bunny-upload', { body: { kind: 'sync' } }).catch(() => {});
    // 1) les chaînes du créateur, 2) leurs productions (requêtes simples, sans filtre imbriqué)
    const { data: chans, error: e1 } = await supabase.from('producers').select('id').eq('owner_id', s.userId ?? '');
    const ids = (chans ?? []).map((c) => c.id);
    const { data, error: e2 } = ids.length
      ? await supabase.from('productions')
          .select('id, slug, title, type, status, poster_url, producer_id, synopsis, banner_url, poster_has_title, trailer_asset_id, trailer_playback_id, created_at, episodes(id, number, title, status, video_asset_id, duration_sec)')
          .in('producer_id', ids).order('created_at', { ascending: false })
      : { data: [], error: null };
    const error = e1 || e2;
    if (error) console.warn('Mes productions', error);
    if (error) { s.showToast(`Chargement impossible : ${error.message}`); setList([]); return; }
    setList(((data ?? []) as any[]).map((p) => ({ ...p, episodes: [...(p.episodes ?? [])].sort((a: Ep, b: Ep) => a.number - b.number) })));
  }, [s]);

  // chargement initial (asynchrone, après le premier affichage) avec resynchronisation Bunny
  useEffect(() => { if (!s.userId) return; const t = setTimeout(() => load(true), 0); return () => clearTimeout(t); }, [s.userId]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = async () => { setRefreshing(true); await load(true); setRefreshing(false); };

  /** Renvoie (ou envoie pour la première fois) la vidéo d'un épisode ou la bande-annonce */
  const resend = async (key: string, kind: 'episode' | 'trailer', id: string) => {
    if (busy[key]) return;
    const [v] = await pickVideos(false);
    if (!v) return;
    if (kind === 'trailer' && v.durationSec > 200) return s.showToast('La bande-annonce doit durer 3 minutes maximum');
    const set = (msg: string | null) => setBusy((b) => { const n = { ...b }; if (msg) n[key] = msg; else delete n[key]; return n; });
    try {
      set('Compression… 0 %');
      const uri = await compressVideo(v.uri, (p) => set(`Compression… ${Math.round(p * 100)} %`));
      set('Envoi… 0 %');
      const onP = (p: number) => set(`Envoi… ${Math.round(p * 100)} %`);
      if (kind === 'trailer') await uploadTrailer(id, v, uri, onP); else await uploadEpisodeVideo(id, v, uri, onP);
      set(null);
      s.showToast('Vidéo envoyée · optimisation en cours');
      load();
      // Bunny met quelques secondes à quelques minutes : on redemande l'état plusieurs fois
      [15, 45, 90, 180].forEach((sec) => setTimeout(() => load(true), sec * 1000));
    } catch (e: any) {
      set(null);
      s.showToast(e?.message ?? 'Envoi interrompu');
    }
  };

  const nb = (st: string) => (list ?? []).filter((p) => p.status === st).length;
  const subtitle = list ? `${nb('publiee')} en ligne · ${nb('soumise')} en validation · ${nb('brouillon')} brouillon(s)` : 'Chargement…';

  return (
    <Screen scroll={false} header={<ScreenHeader title="Mes productions" subtitle={subtitle} />}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />} contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: 40 }}>
        {!list && <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />}

        {list?.length === 0 && (
          <Glass style={{ padding: space.xl, alignItems: 'center', gap: 8, marginBottom: space.lg }}>
            <Ionicons name="film-outline" size={30} color={colors.gold} />
            <T v="label">Créez votre première production</T>
            <T v="caption" style={{ textAlign: 'center' }}>Ajoutez une affiche, une bande-annonce et vos épisodes : ils apparaîtront ici.</T>
          </Glass>
        )}

        {list?.map((p) => {
          const [stLabel, stColor] = PROD_STATUS[p.status] ?? [p.status, colors.ivoryDim];
          const ready = p.episodes.filter((e) => e.status === 'pret').length;
          const missing = p.episodes.filter((e) => (e.status === 'import' && !e.video_asset_id) || e.status === 'erreur').length;
          const isOpen = open === p.id;
          return (
            <Glass key={p.id} style={{ padding: 10, marginBottom: 12 }}>
              <Pressable onPress={() => { tap(); setOpen(isOpen ? null : p.id); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                <View style={{ width: 64, height: 96, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: '#2A1A0E', alignItems: 'center', justifyContent: 'center' }}>
                  {p.poster_url ? <Image source={{ uri: p.poster_url }} style={{ width: 64, height: 96 }} contentFit="cover" /> : <Ionicons name="image-outline" size={22} color={colors.ivoryFaint} />}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T v="label" numberOfLines={2}>{p.title}</T>
                  <T v="caption">{TYPE[p.type] ?? p.type} · {ready}/{p.episodes.length} épisode(s) prêt(s)</T>
                  {missing > 0 && <T v="caption" style={{ color: colors.danger }}>{missing} vidéo(s) à envoyer</T>}
                  <View style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginTop: 2 }}>
                    <T v="caption" style={{ color: stColor }}>{stLabel}</T>
                  </View>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.ivoryDim} />
              </Pressable>

              {isOpen && (
                <View style={{ marginTop: 10, borderTopWidth: 1, borderColor: 'rgba(217,183,124,0.15)' }}>
                  <T v="caption" style={{ marginTop: 10, color: colors.gold, letterSpacing: 1 }}>INFOS DE LA SÉRIE</T>
                  {(['title', 'synopsis'] as const).map((field) => pedit?.id === p.id && pedit.field === field ? (
                    <View key={field} style={{ paddingVertical: 10, gap: 8 }}>
                      <T v="caption">{field === 'title' ? 'Titre' : 'Résumé'}</T>
                      <TextInput value={pedit.text} onChangeText={(text) => setPedit({ ...pedit, text })} autoFocus multiline={field === 'synopsis'}
                        maxLength={field === 'title' ? 120 : 2000} placeholderTextColor={colors.ivoryFaint}
                        placeholder={field === 'title' ? 'Titre de la série' : 'Décrivez votre histoire…'}
                        style={{ color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, minHeight: field === 'title' ? 44 : 100, paddingHorizontal: 12, paddingVertical: 10, textAlignVertical: 'top', borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(255,255,255,0.04)' }} />
                      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                        <Pressable onPress={() => setPedit(null)} style={{ paddingHorizontal: 14, paddingVertical: 7 }}><T v="caption">Annuler</T></Pressable>
                        <Pressable onPress={saveProdText} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, backgroundColor: colors.gold }}><T v="caption" style={{ color: colors.black }}>Enregistrer</T></Pressable>
                      </View>
                    </View>
                  ) : (
                    <Row key={field} icon={field === 'title' ? 'text-outline' : 'document-text-outline'} color={colors.ivoryDim}
                      title={field === 'title' ? 'Titre' : 'Résumé'}
                      status={(field === 'title' ? p.title : p.synopsis) || 'Aucun'}
                      action="Modifier" onAction={() => setPedit({ id: p.id, field, text: (field === 'title' ? p.title : p.synopsis) ?? '' })} />
                  ))}
                  <Row icon="image-outline" color={p.poster_url ? colors.success : colors.ivoryDim} title="Affiche (2:3)"
                    status={busy[`poster-${p.id}`] ?? (p.poster_url ? 'Ajoutée' : 'Aucune')}
                    action={busy[`poster-${p.id}`] ? undefined : 'Changer'} onAction={() => changeImage(p, 'poster')} />
                  {p.poster_url && (
                    <Pressable onPress={() => updateProd(p.id, { poster_has_title: !p.poster_has_title })} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 28, paddingBottom: 6 }}>
                      <Ionicons name={p.poster_has_title ? 'checkbox' : 'square-outline'} size={18} color={colors.gold} />
                      <T v="caption">Le titre est déjà écrit sur l’affiche</T>
                    </Pressable>
                  )}
                  <Row icon="tablet-landscape-outline" color={p.banner_url ? colors.success : colors.ivoryDim} title="Bannière (16:9)"
                    status={busy[`banner-${p.id}`] ?? (p.banner_url ? 'Ajoutée' : 'Aucune')}
                    action={busy[`banner-${p.id}`] ? undefined : p.banner_url ? 'Changer' : 'Ajouter'} onAction={() => changeImage(p, 'banner')} />

                  <T v="caption" style={{ marginTop: 12, color: colors.gold, letterSpacing: 1 }}>VIDÉOS</T>
                  {/* bande-annonce */}
                  <Row icon="film-outline" title="Bande-annonce"
                    status={busy[`t-${p.id}`] ?? (p.trailer_playback_id ? 'Prête' : p.trailer_asset_id ? 'Optimisation…' : 'Aucune')}
                    color={p.trailer_playback_id ? colors.success : p.trailer_asset_id ? colors.gold : colors.ivoryDim}
                    action={busy[`t-${p.id}`] ? undefined : p.trailer_playback_id ? 'Remplacer' : 'Envoyer'}
                    onAction={() => resend(`t-${p.id}`, 'trailer', p.id)} />
                  {p.trailer_playback_id && !busy[`t-${p.id}`] && (
                    <Pressable onPress={() => router.push(`/studio/trailer/${p.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 28, paddingBottom: 8 }}>
                      <Ionicons name="cut-outline" size={16} color={colors.gold} />
                      <T v="caption" style={{ color: colors.gold }}>Choisir l’extrait de 10 s pour l’accueil</T>
                    </Pressable>
                  )}
                  {/* épisodes */}
                  {p.episodes.map((e) => {
                    const waiting = e.status === 'import' && !!e.video_asset_id;
                    const [l, c] = waiting ? ['Envoyée · en attente de Bunny…', colors.gold] as [string, string] : EP_STATUS[e.status] ?? [e.status, colors.ivoryDim];
                    const dur = e.duration_sec ? ` · ${Math.floor(e.duration_sec / 60)} min ${e.duration_sec % 60} s` : '';
                    if (edit?.id === e.id) {
                      return (
                        <View key={e.id} style={{ paddingVertical: 10, gap: 8 }}>
                          <T v="caption">Titre de l’épisode {e.number}</T>
                          <TextInput value={edit.text} onChangeText={(text) => setEdit({ id: e.id, text })} autoFocus maxLength={80}
                            placeholder="Ex. : Le retour" placeholderTextColor={colors.ivoryFaint} onSubmitEditing={saveTitle} returnKeyType="done"
                            style={{ color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, height: 44, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(255,255,255,0.04)' }} />
                          <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
                            <Pressable onPress={() => setEdit(null)} style={{ paddingHorizontal: 14, paddingVertical: 7 }}><T v="caption">Annuler</T></Pressable>
                            <Pressable onPress={saveTitle} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14, backgroundColor: colors.gold }}><T v="caption" style={{ color: colors.black }}>Enregistrer</T></Pressable>
                          </View>
                        </View>
                      );
                    }
                    return (
                      <Row key={e.id} onRename={() => setEdit({ id: e.id, text: e.title })} icon={e.status === 'pret' ? 'checkmark-circle' : 'cloud-upload-outline'} title={`Ép. ${e.number} · ${e.title}`}
                        status={busy[e.id] ?? `${l}${dur}`} color={busy[e.id] ? colors.gold : c}
                        action={busy[e.id] ? undefined : e.status === 'pret' ? 'Remplacer' : e.status === 'encodage' ? undefined : waiting ? 'Renvoyer' : 'Envoyer la vidéo'}
                        onAction={() => resend(e.id, 'episode', e.id)} />
                    );
                  })}
                  {p.status === 'publiee' && (
                    <Pressable onPress={() => router.push(`/series/${p.slug}`)} style={{ paddingTop: 12, alignItems: 'center' }}>
                      <T v="small" style={{ color: colors.gold }}>Voir la fiche publique</T>
                    </Pressable>
                  )}
                  {p.status === 'soumise' && <T v="caption" style={{ paddingTop: 10, textAlign: 'center' }}>En attente de validation par l’équipe Ciné Saga.</T>}
                </View>
              )}
            </Glass>
          );
        })}

        <T v="caption" style={{ textAlign: 'center', marginVertical: space.md }}>Tirez vers le bas pour actualiser l’état des vidéos.</T>
        <GoldButton label="Créer une production" icon="add" onPress={() => router.push('/studio/create')} />
      </ScrollView>
    </Screen>
  );
}

function Row({ icon, title, status, color, action, onAction, onRename }: { icon: any; title: string; status: string; color: string; action?: string; onAction: () => void; onRename?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
      <Ionicons name={icon} size={18} color={color} />
      <Pressable style={{ flex: 1 }} onPress={onRename} disabled={!onRename}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <T v="small" numberOfLines={1} style={{ flexShrink: 1 }}>{title}</T>
          {onRename && <Ionicons name="pencil" size={13} color={colors.gold} />}
        </View>
        <T v="caption" numberOfLines={2} style={{ color }}>{status}</T>
      </Pressable>
      {action && (
        <Pressable onPress={() => { tap(); onAction(); }} hitSlop={8} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.goldBorder }}>
          <T v="caption" style={{ color: colors.gold }}>{action}</T>
        </Pressable>
      )}
    </View>
  );
}
