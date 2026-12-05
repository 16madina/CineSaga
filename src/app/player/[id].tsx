import { useCatalog } from '../../catalog';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Pressable, FlatList, useWindowDimensions, StyleSheet, Modal, ScrollView, Text, Switch, GestureResponderEvent, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView, VideoPlayer } from 'expo-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as ScreenOrientation from 'expo-screen-orientation';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { RectangleHorizontal, RectangleVertical, ChevronDown, Play, Pause, RotateCcw, RotateCw, ListVideo, Settings2, Captions, Gauge, Lock, Volume2, FastForward, Rewind, Check } from 'lucide-react-native';
import { byId, Episode, VIDEO_URL, videoUrl } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass } from '../../components/LiquidGlass';
import { PosterArt } from '../../components/Poster';
import { UnlockSheet } from '../../components/UnlockSheet';
import { NextEpisodeCapsule } from '../../components/NextEpisodeCapsule';

type Sheet = null | 'episodes' | 'quality' | 'subtitles' | 'speed';
const OPTIONS = {
  quality: ['Auto', '1080p', '720p', '480p', 'Économie de données'],
  subtitles: ['Désactivés', 'Français', 'English', 'Wolof'],
  speed: ['0.75x', '1x', '1.25x', '1.5x', '2x'],
} as const;

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const DOUBLE_TAP_MS = 260;

function PlayerScreen() {
  const { id, ep, trailer } = useLocalSearchParams<{ id: string; ep?: string; trailer?: string }>();
  const p = byId(id);
  const s = useStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Episode>>(null);
  const landscape = width > height;

  // Rotation autorisée uniquement dans le lecteur (16:9 en paysage), retour au portrait à la sortie
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT).catch(() => {});
    return () => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); };
  }, []);
  const startIndex = Math.min(p.episodes.length - 1, Math.max(0, Number(ep ?? s.progress[id]?.episode ?? 1) - 1));

  const [index, setIndex] = useState(startIndex);
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [prefs, setPrefs] = useState({ quality: 'Auto', subtitles: 'Français', speed: '1x', autoplay: true });
  const [unlockFor, setUnlockFor] = useState<Episode | null>(null);
  const [seekFlash, setSeekFlash] = useState<null | 'back' | 'fwd'>(null);
  const [boost, setBoost] = useState(false);

  // Deux lecteurs : l'épisode actif + l'épisode suivant préchargé (un seul joue à la fois)
  const playerA = useVideoPlayer(VIDEO_URL, (pl) => { pl.loop = false; });
  const playerB = useVideoPlayer(VIDEO_URL, (pl) => { pl.loop = false; });
  const players: VideoPlayer[] = [playerA, playerB];
  const loaded = useRef<[number, number]>([-1, -1]);
  const active = players[index % 2];

  const controls = useSharedValue(1);
  const [controlsOn, setControlsOn] = useState(true);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const tapTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = useRef(0);

  const isLocked = useCallback((e: Episode) => !trailer && !e.free && !s.unlocked.includes(e.id) && !(s.premium && p.original), [s.unlocked, s.premium]);
  const e = p.episodes[index];
  const next = p.episodes[index + 1];

  /* ── affichage des contrôles ── */
  const setControls = (on: boolean) => { controls.value = withTiming(on ? 1 : 0, { duration: on ? 220 : 600 }); setControlsOn(on); };
  const scheduleHide = () => { clearTimeout(hideTimer.current); hideTimer.current = setTimeout(() => setControls(false), 3500); };
  useEffect(() => { scheduleHide(); return () => { clearTimeout(hideTimer.current); clearTimeout(tapTimer.current); }; }, []);

  /* ── changement d'épisode : un seul actif, le suivant préchargé ── */
  useEffect(() => {
    players.forEach((pl, k) => { if (k !== index % 2) pl.pause(); });
    if (isLocked(e)) { active.pause(); setPlaying(false); setUnlockFor(e); return; }
    const start = async () => {
      if (loaded.current[index % 2] !== index) { await active.replaceAsync(videoUrl(e)); loaded.current[index % 2] = index; }
      active.currentTime = 0;
      active.playbackRate = parseFloat(prefs.speed);
      active.play(); setPlaying(true);
      // préchargement de l'épisode suivant
      if (next && !isLocked(next)) {
        const other = players[(index + 1) % 2];
        if (loaded.current[(index + 1) % 2] !== index + 1) { await other.replaceAsync(videoUrl(next)); loaded.current[(index + 1) % 2] = index + 1; }
        other.pause(); other.currentTime = 0;
      }
    };
    start();
    s.setProgress(p.id, e.number, 0.02);
  }, [index]);

  useEffect(() => { listRef.current?.scrollToOffset({ offset: index * height, animated: false }); }, [height]);

  /* ── temps réel + enchaînement automatique ── */
  useEffect(() => {
    const iv = setInterval(() => {
      const cur = active.currentTime, dur = active.duration || 0;
      setTime({ cur, dur });
      setPlaying(active.playing);
    }, 250);
    return () => clearInterval(iv);
  }, [index, prefs.autoplay]);

  // fin réelle de l'épisode → épisode suivant (si lecture automatique)
  useEffect(() => {
    const sub = active.addListener('playToEnd', () => { if (next && prefs.autoplay && !trailer) goTo(index + 1); });
    return () => sub.remove();
  }, [index, prefs.autoplay]);

  useEffect(() => { if (!boost) active.playbackRate = parseFloat(prefs.speed); }, [prefs.speed, boost, index]);

  const goTo = (i: number) => {
    if (i < 0 || i >= p.episodes.length) return;
    Haptics.selectionAsync().catch(() => {});
    listRef.current?.scrollToIndex({ index: i, animated: true });
    setIndex(i);
  };
  const toggle = () => { tap(); playing ? active.pause() : active.play(); setPlaying(!playing); scheduleHide(); };
  const seek = (d: number) => { active.currentTime = Math.max(0, Math.min(time.dur || 1e9, active.currentTime + d)); };
  const close = () => { s.setProgress(p.id, e.number, time.dur ? time.cur / time.dur : 0.1); router.back(); };

  /* ── gestes : simple toucher, double toucher ±10 s, appui long ×2 ── */
  const onTap = (ev: GestureResponderEvent) => {
    const x = ev.nativeEvent.locationX;
    const now = Date.now();
    if (now - lastTap.current < DOUBLE_TAP_MS) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      const fwd = x > width / 2;
      seek(fwd ? 10 : -10);
      setSeekFlash(fwd ? 'fwd' : 'back');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setTimeout(() => setSeekFlash(null), 650);
      return;
    }
    lastTap.current = now;
    tapTimer.current = setTimeout(() => { setControls(!controlsOn); if (!controlsOn) scheduleHide(); }, DOUBLE_TAP_MS);
  };
  const onLongPress = () => { setBoost(true); active.playbackRate = 2; Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); };
  const onPressOut = () => { if (boost) { setBoost(false); active.playbackRate = parseFloat(prefs.speed); } };

  const cStyle = useAnimatedStyle(() => ({ opacity: controls.value }));
  const remaining = time.dur > 0 ? time.dur - time.cur : Infinity;
  // seulement une fois la vidéo réellement en lecture (pas pendant le chargement, où le temps est celui de la vidéo précédente),
  // et jamais plus tôt que le dernier tiers d'un épisode court
  const showCapsule = !!next && !trailer && playing && time.cur > 1 && remaining > 0 && remaining <= Math.min(10, time.dur / 3);
  const progress = time.dur ? time.cur / time.dur : 0;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {/* Pages verticales : un épisode = un écran */}
      <FlatList
        ref={listRef}
        data={p.episodes}
        keyExtractor={(x) => x.id}
        pagingEnabled
        decelerationRate="fast"
        initialScrollIndex={startIndex}
        getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
        showsVerticalScrollIndicator={false}
        windowSize={3}
        onMomentumScrollEnd={(ev) => { const i = Math.round(ev.nativeEvent.contentOffset.y / height); if (i !== index) setIndex(i); }}
        renderItem={({ item, index: i }) => {
          const locked = isLocked(item);
          const mounted = !locked && (i === index || i === index + 1);
          return (
            <Pressable onPress={onTap} onLongPress={onLongPress} onPressOut={onPressOut} delayLongPress={350} style={{ width, height }}>
              <View style={[StyleSheet.absoluteFill, { opacity: mounted ? 0 : 1 }]}>
                <PosterArt p={p} width={width} height={height} showTitle={false} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} />
              </View>
              {mounted && (
                <VideoView player={players[i % 2]} style={StyleSheet.absoluteFill} contentFit={landscape ? 'contain' : 'cover'} nativeControls={false} />
              )}
              {locked && (
                <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: 14 }]}>
                  <LiquidGlass radius={32} level="strong" style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
                    <View><Lock size={26} strokeWidth={1.6} color={colors.gold} /></View>
                  </LiquidGlass>
                  <Text style={{ fontFamily: fonts.display, fontSize: 26, color: colors.ivory }}>Épisode {item.number}</Text>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(245,241,233,0.7)' }}>Débloquez la suite de l’histoire</Text>
                  <Pressable onPress={() => setUnlockFor(item)} style={{ marginTop: 6 }}>
                    <View style={{ height: 48, borderRadius: 24, overflow: 'hidden' }}>
                      <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 48, paddingHorizontal: 26, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Lock size={16} strokeWidth={2} color={colors.black} />
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.black }}>Débloquer</Text>
                      </LinearGradient>
                    </View>
                  </Pressable>
                </View>
              )}
            </Pressable>
          );
        }}
      />

      {/* Retour visuel double toucher */}
      {seekFlash && (
        <Animated.View entering={ZoomIn.duration(180)} exiting={FadeOut.duration(250)} pointerEvents="none"
          style={{ position: 'absolute', top: height / 2 - 40, [seekFlash === 'fwd' ? 'right' : 'left']: 40 }}>
          <LiquidGlass radius={40} level="strong" style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ alignItems: 'center' }}>
              {seekFlash === 'fwd' ? <FastForward size={24} color={colors.ivory} fill={colors.ivory} /> : <Rewind size={24} color={colors.ivory} fill={colors.ivory} />}
              <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ivory, marginTop: 2 }}>10 s</Text>
            </View>
          </LiquidGlass>
        </Animated.View>
      )}

      {/* Indicateur ×2 (appui long) */}
      {boost && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} pointerEvents="none" style={{ position: 'absolute', top: insets.top + 64, alignSelf: 'center' }}>
          <LiquidGlass radius={18} level="strong" style={{ height: 36, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <FastForward size={14} color={colors.gold} fill={colors.gold} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ivory }}>Vitesse ×2</Text>
          </LiquidGlass>
        </Animated.View>
      )}

      {/* Contrôles (disparaissent après inactivité) */}
      <Animated.View style={[StyleSheet.absoluteFill, cStyle]} pointerEvents={controlsOn ? 'box-none' : 'none'}>
        <LinearGradient colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']} style={{ height: insets.top + 120 }} pointerEvents="none" />
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.75)']} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 260 }} pointerEvents="none" />

        {/* En-tête discret */}
        <View style={{ position: 'absolute', top: insets.top + 8, left: 16 + insets.left, right: 16 + insets.right, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable hitSlop={10} onPress={close}>
            <LiquidGlass radius={20} level="regular" style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
              <View><ChevronDown size={22} strokeWidth={1.6} color={colors.ivory} /></View>
            </LiquidGlass>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>{p.title}</Text>
            <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.65)' }}>
              {trailer ? 'Bande-annonce' : `Épisode ${e.number} · ${e.title}`}
            </Text>
          </View>
          <Pressable hitSlop={10} onPress={() => { tap(); ScreenOrientation.lockAsync(landscape ? ScreenOrientation.OrientationLock.PORTRAIT_UP : ScreenOrientation.OrientationLock.LANDSCAPE_RIGHT).catch(() => {}); scheduleHide(); }}>
            <LiquidGlass radius={20} level="regular" style={{ height: 40, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {landscape ? <RectangleVertical size={18} strokeWidth={1.6} color={colors.ivory} /> : <RectangleHorizontal size={18} strokeWidth={1.6} color={colors.ivory} />}
              <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ivory }}>{landscape ? '9:16' : '16:9'}</Text>
            </LiquidGlass>
          </Pressable>
        </View>

        {/* Lecture / pause centrale */}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: height / 2 - 40, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 44 }}>
          <Pressable hitSlop={10} onPress={() => { seek(-10); scheduleHide(); }}><RotateCcw size={28} strokeWidth={1.5} color={colors.ivory} /></Pressable>
          <Pressable onPress={toggle}>
            <LiquidGlass radius={40} level="strong" style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}>
              <View>{playing ? <Pause size={30} color={colors.ivory} fill={colors.ivory} /> : <Play size={30} color={colors.ivory} fill={colors.ivory} style={{ marginLeft: 4 }} />}</View>
            </LiquidGlass>
          </Pressable>
          <Pressable hitSlop={10} onPress={() => { seek(10); scheduleHide(); }}><RotateCw size={28} strokeWidth={1.5} color={colors.ivory} /></Pressable>
        </View>

        {/* Bas : progression + options */}
        <View style={{ position: 'absolute', bottom: insets.bottom + 12, left: 16 + insets.left, right: 16 + insets.right }}>
          <Pressable
            onPress={(ev) => { if (time.dur) { const f = Math.max(0, Math.min(1, (ev.nativeEvent.pageX - 16 - insets.left) / (width - 32 - insets.left - insets.right))); active.currentTime = f * time.dur; setTime({ cur: f * time.dur, dur: time.dur }); scheduleHide(); } }}
            hitSlop={{ top: 10, bottom: 10 }} style={{ height: 28, justifyContent: 'center' }}>
            <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)' }}>
              <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${progress * 100}%`, height: 3, borderRadius: 2 }} />
            </View>
            <View style={{ position: 'absolute', left: `${progress * 100}%`, marginLeft: -6, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.ivory }} />
          </Pressable>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: colors.ivory }}>{fmt(time.cur)}</Text>
            <Text style={{ fontFamily: fonts.medium, fontSize: 11, color: 'rgba(245,241,233,0.6)' }}>{time.dur ? `-${fmt(time.dur - time.cur)}` : '--:--'}</Text>
          </View>
          <LiquidGlass radius={24} level="strong" style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 10, marginTop: 10 }}>
            {([[ListVideo, 'Épisodes', 'episodes'], [Settings2, prefs.quality === 'Économie de données' ? 'Éco' : prefs.quality, 'quality'], [Captions, 'Sous-titres', 'subtitles'], [Gauge, prefs.speed, 'speed']] as const).map(([I, label, key]) => (
              <Pressable key={key} onPress={() => { tap(); setSheet(key); clearTimeout(hideTimer.current); }} style={{ alignItems: 'center', gap: 4, minWidth: 64 }}>
                <I size={20} strokeWidth={1.5} color={colors.ivory} />
                <Text style={{ fontFamily: fonts.medium, fontSize: 10, color: colors.ivory }}>{label}</Text>
              </Pressable>
            ))}
          </LiquidGlass>
        </View>
      </Animated.View>

      {/* Capsule « Prochain épisode » — 10 dernières secondes, coin inférieur droit */}
      {showCapsule && (
        <View pointerEvents="box-none" style={{ position: 'absolute', right: 16 + insets.right, bottom: controlsOn ? insets.bottom + 150 : insets.bottom + 24 }}>
          <NextEpisodeCapsule remaining={remaining} number={next!.number} title={next!.title} onPress={() => goTo(index + 1)} />
        </View>
      )}

      {/* Panneaux d'options en verre */}
      {sheet && (
        <Modal transparent animationType="slide" onRequestClose={() => setSheet(null)}>
          <Pressable style={{ flex: 1 }} onPress={() => { setSheet(null); scheduleHide(); }} />
          <LiquidGlass radius={28} level="strong" style={{ maxHeight: height * 0.6, paddingTop: 10, paddingHorizontal: 20, paddingBottom: insets.bottom + 16, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }}>
            <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(245,241,233,0.3)', marginBottom: 14 }} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory, marginBottom: 8 }}>
              {sheet === 'episodes' ? p.title : sheet === 'quality' ? 'Qualité vidéo' : sheet === 'subtitles' ? 'Sous-titres & langue' : 'Vitesse de lecture'}
            </Text>
            {sheet === 'episodes' && (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
                <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: 'rgba(245,241,233,0.8)' }}>Lecture automatique</Text>
                <Switch value={prefs.autoplay} onValueChange={(v) => setPrefs({ ...prefs, autoplay: v })} trackColor={{ true: colors.gold, false: 'rgba(255,255,255,0.15)' }} thumbColor={colors.ivory} />
              </View>
            )}
            <ScrollView>
              {sheet === 'episodes'
                ? p.episodes.map((x, i) => {
                    const cur = i === index;
                    const lk = isLocked(x);
                    return (
                      <Pressable key={x.id} onPress={() => { setSheet(null); goTo(i); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 14 }}>
                        <Text style={{ width: 28, fontFamily: fonts.semibold, fontSize: 14, color: cur ? colors.gold : 'rgba(245,241,233,0.5)' }}>{x.number}</Text>
                        <Text style={{ flex: 1, fontFamily: fonts.medium, fontSize: 14, color: cur ? colors.gold : colors.ivory }}>{x.title}</Text>
                        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.45)', marginRight: 8 }}>{x.duration} min</Text>
                        {lk ? <Lock size={15} strokeWidth={1.7} color="rgba(245,241,233,0.4)" /> : cur ? <Volume2 size={16} strokeWidth={1.7} color={colors.gold} /> : <Play size={14} color={colors.gold} />}
                      </Pressable>
                    );
                  })
                : (OPTIONS[sheet] as readonly string[]).map((o) => {
                    const on = prefs[sheet] === o;
                    return (
                      <Pressable key={o} onPress={() => { tap(); setPrefs({ ...prefs, [sheet]: o }); setSheet(null); scheduleHide(); }} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14 }}>
                        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: on ? colors.gold : colors.ivory }}>{o}</Text>
                        {on && <Check size={18} strokeWidth={2} color={colors.gold} />}
                      </Pressable>
                    );
                  })}
            </ScrollView>
          </LiquidGlass>
        </Modal>
      )}

      <UnlockSheet p={p} episode={unlockFor} onClose={() => setUnlockFor(null)}
        onUnlocked={() => { active.replaceAsync(videoUrl(e)).then(() => { loaded.current[index % 2] = index; active.play(); setPlaying(true); }); }} />
    </View>
  );
}

/** Attend le catalogue en ligne : une production de créateur n'est connue qu'une fois chargé (évite le plantage) */
export default function Player() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { status } = useCatalog();
  if (!byId(id)) {
    return (
      <View style={{ flex: 1, backgroundColor: '#09090B', alignItems: 'center', justifyContent: 'center' }}>
        {status === 'loading' ? <ActivityIndicator color="#D9B77C" /> : <Text style={{ color: 'rgba(245,241,233,0.7)' }}>Cette production n’est pas disponible.</Text>}
      </View>
    );
  }
  return <PlayerScreen />;
}
