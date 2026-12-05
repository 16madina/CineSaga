import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { config } from '../theme';
import { bunnySource } from '../data';

/**
 * Aperçu façon Netflix : l'affiche s'affiche d'abord, puis la bande-annonce démarre en fondu,
 * sans le son et en boucle, tant que la vue est active. Rien n'est rendu sans bande-annonce prête.
 */
export function TrailerPreview({ playbackId, active, delay = 1500, maxMs, start = 0 }: { playbackId?: string; active: boolean; delay?: number; maxMs?: number; start?: number }) {
  const src = playbackId && config.bunnyCdnHost ? `https://${config.bunnyCdnHost}/${playbackId}/playlist.m3u8` : null;
  const [show, setShow] = useState(false);
  const player = useVideoPlayer(src ? bunnySource(src) : null, (p) => { p.muted = true; p.loop = true; });

  // vidéo illisible : on n'affiche rien (sinon iOS dessine une icône de lecture barrée sur l'affiche)
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => { if (status === 'error') setFailed(true); });
    return () => sub.remove();
  }, [player]);

  useEffect(() => {
    if (!src || !active) { player.pause(); return; }
    let stop: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      player.currentTime = start; player.play(); setShow(true); // repart au début de l'extrait choisi à chaque affichage
      // durée limitée : fondu de sortie, l'affiche réapparaît
      if (maxMs) stop = setTimeout(() => { setShow(false); setTimeout(() => player.pause(), 400); }, maxMs);
    }, delay);
    return () => { clearTimeout(t); clearTimeout(stop); player.pause(); setShow(false); };
  }, [src, active, delay, maxMs, start, player]);

  if (!src || !active || !show || failed) return null;
  return (
    <Animated.View entering={FadeIn.duration(700)} exiting={FadeOut.duration(800)} style={StyleSheet.absoluteFill} pointerEvents="none">
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
    </Animated.View>
  );
}
