import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, PanResponder, ActivityIndicator, useWindowDimensions, Platform } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView, VideoThumbnail } from 'expo-video';
import { colors, space, radius, config } from '../../../theme';
import { T, GoldButton, Screen, ScreenHeader } from '../../../components/ui';
import { supabase } from '../../../lib/supabase';
import { useStore } from '../../../store';
import { useCatalog } from '../../../catalog';
import { bunnySource } from '../../../data';

const CLIP = 10; // durée de l'extrait affiché en aperçu sur l'accueil (secondes)
const THUMBS = 8;
/** déplace la lecture (hors rendu React) */
function seek(p: { currentTime: number }, t: number) { p.currentTime = t; }
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Choix de l'extrait de 10 s de la bande-annonce (façon CapCut) :
 * frise de miniatures + cadre doré à faire glisser ; l'extrait tourne en boucle au-dessus.
 */
export default function TrailerExtract() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStore();
  const catalog = useCatalog();
  const { width } = useWindowDimensions();
  const trackW = Math.min(width, 640) - space.xl * 2;

  // le doigt sert à déplacer le cadre : on coupe le « retour par balayage » ici et dans la navigation parente
  const navigation = useNavigation();
  useEffect(() => {
    const parents = [navigation, navigation.getParent(), navigation.getParent()?.getParent()].filter(Boolean) as any[];
    parents.forEach((n) => n.setOptions({ gestureEnabled: false, fullScreenGestureEnabled: false }));
    return () => parents.forEach((n) => n.setOptions({ gestureEnabled: true }));
  }, [navigation]);

  const [prod, setProd] = useState<{ title: string; playback: string | null; start: number } | null>(null);
  const [dur, setDur] = useState(0);
  const [start, setStart] = useState(0);
  const [thumbs, setThumbs] = useState<VideoThumbnail[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      const { data } = await supabase.from('productions').select('title, trailer_playback_id, trailer_preview_start').eq('id', id).maybeSingle();
      setProd({ title: data?.title ?? '', playback: data?.trailer_playback_id ?? null, start: Number(data?.trailer_preview_start ?? 0) });
      setStart(Number(data?.trailer_preview_start ?? 0));
    }, 0);
    return () => clearTimeout(t);
  }, [id]);

  const src = useMemo(() => (prod?.playback && config.bunnyCdnHost ? bunnySource(`https://${config.bunnyCdnHost}/${prod.playback}/playlist.m3u8`) : null), [prod]);
  const player = useVideoPlayer(src, (p) => { p.muted = true; p.loop = false; });

  // durée connue → miniatures réparties sur toute la bande-annonce
  useEffect(() => {
    const sub = player.addListener('statusChange', async ({ status }) => {
      if (status !== 'readyToPlay' || dur) return;
      const d = player.duration || 0;
      setDur(d);
      seek(player, Math.min(start, Math.max(0, d - CLIP))); player.play();
      if (Platform.OS !== 'web' && d > 0) {
        try { setThumbs(await player.generateThumbnailsAsync(Array.from({ length: THUMBS }, (_, i) => (d * (i + 0.5)) / THUMBS), { maxWidth: 160 })); } catch { /* frise sans images */ }
      }
    });
    return () => sub.remove();
  }, [player, dur, start]);

  // l'aperçu boucle sur l'extrait choisi
  useEffect(() => {
    if (!dur) return;
    const iv = setInterval(() => { if (player.currentTime >= start + CLIP || player.currentTime < start - 0.5) { seek(player, start); player.play(); } }, 200);
    return () => clearInterval(iv);
  }, [player, start, dur]);

  // cadre de 10 s à faire glisser sur la frise
  const winW = dur > CLIP ? Math.max(28, (CLIP / dur) * trackW) : trackW;
  const maxStart = Math.max(0, dur - CLIP);
  // le glissement lit des valeurs à jour via des refs, mises à jour après chaque rendu
  const live = useRef({ start: 0, dur: 0, maxStart: 0, trackW: 0, winW: 0, grab: 0, player });
  useEffect(() => { live.current = { ...live.current, start, dur, maxStart, trackW, winW, player }; });
  // les gestionnaires ne lisent les refs qu'au moment du geste (jamais pendant le rendu)
  // eslint-disable-next-line react-hooks/refs
  const [pan] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false, // la page ne reprend pas le geste en cours
    onShouldBlockNativeResponder: () => true,
    onPanResponderGrant: () => { live.current.grab = live.current.start; live.current.player.pause(); },
    onPanResponderMove: (_, g) => {
      const L = live.current;
      if (!L.dur || L.dur <= CLIP) return;
      const next = Math.min(L.maxStart, Math.max(0, L.grab + (g.dx / (L.trackW - L.winW)) * L.maxStart));
      setStart(next); seek(L.player, next);
    },
    onPanResponderRelease: () => { seek(live.current.player, live.current.start); live.current.player.play(); },
  }));

  const save = async () => {
    if (saving) return;
    setSaving(true);
    const { error } = await supabase.rpc('studio_update_production', { p_id: id, p: { trailer_preview_start: Math.round(start * 10) / 10 } });
    setSaving(false);
    if (error) return s.showToast('Enregistrement impossible');
    catalog.reload();
    s.showToast('Extrait enregistré');
    router.back();
  };

  const left = dur > CLIP ? (start / maxStart) * (trackW - winW) : 0;

  return (
    <Screen scroll={false} header={<ScreenHeader title="Extrait de l’aperçu" subtitle={prod?.title ?? ''} />}>
      <View style={{ paddingHorizontal: space.xl, alignItems: 'center' }}>
        {!prod && <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />}
        {prod && !prod.playback && (
          <T v="body" style={{ textAlign: 'center', marginTop: 30 }}>La bande-annonce n’est pas encore prête. Revenez quand elle affiche « Prête » dans Mes productions.</T>
        )}
        {prod?.playback && (
          <>
            <T v="small" style={{ color: colors.ivoryDim, textAlign: 'center', marginBottom: space.md }}>
              Faites glisser le cadre doré pour choisir les {CLIP} secondes qui tourneront sur l’accueil.
            </T>
            <View style={{ width: trackW, aspectRatio: 9 / 16, maxHeight: 420, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#000' }}>
              <VideoView player={player} style={{ flex: 1 }} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
              {!dur && <ActivityIndicator color={colors.gold} style={{ position: 'absolute', alignSelf: 'center', top: '45%' }} />}
            </View>

            {/* frise + cadre */}
            <View style={{ width: trackW, height: 64, marginTop: space.lg, borderRadius: 10, overflow: 'hidden', backgroundColor: '#1A120B', flexDirection: 'row' }}>
              {thumbs.length
                ? thumbs.map((th, i) => <Image key={i} source={th} style={{ flex: 1, height: 64 }} contentFit="cover" />)
                : Array.from({ length: THUMBS }).map((_, i) => <View key={i} style={{ flex: 1, borderRightWidth: 1, borderColor: 'rgba(217,183,124,0.12)' }} />)}
              <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: left, backgroundColor: 'rgba(0,0,0,0.6)' }} />
              <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: left + winW, right: 0, backgroundColor: 'rgba(0,0,0,0.6)' }} />
              <View {...pan.panHandlers} hitSlop={{ top: 16, bottom: 16, left: 12, right: 12 }}
                style={{ position: 'absolute', top: 0, bottom: 0, left, width: winW, borderWidth: 3, borderColor: colors.gold, borderRadius: 8 }} />
            </View>
            <View style={{ width: trackW, flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <T v="caption">0:00</T>
              <T v="caption" style={{ color: colors.gold }}>{dur ? `${fmt(start)} → ${fmt(Math.min(dur, start + CLIP))}` : 'Chargement…'}</T>
              <T v="caption">{dur ? fmt(dur) : ''}</T>
            </View>
            {dur > 0 && dur <= CLIP && <T v="caption" style={{ marginTop: 8, textAlign: 'center' }}>Votre bande-annonce dure moins de {CLIP} s : elle sera jouée en entier.</T>}

            <GoldButton label={saving ? 'Enregistrement…' : 'Enregistrer cet extrait'} icon="checkmark" style={{ marginTop: space.xl, alignSelf: 'stretch' }} onPress={save} />
            <Pressable onPress={() => router.back()} style={{ padding: space.md }}><T v="small" style={{ color: colors.ivoryDim }}>Annuler</T></Pressable>
          </>
        )}
      </View>
    </Screen>
  );
}
