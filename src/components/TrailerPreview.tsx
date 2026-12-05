import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { config } from '../theme';

/**
 * Aperçu façon Netflix : l'affiche s'affiche d'abord, puis la bande-annonce démarre en fondu,
 * sans le son et en boucle, tant que la vue est active. Rien n'est rendu sans bande-annonce prête.
 */
export function TrailerPreview({ playbackId, active, delay = 1500 }: { playbackId?: string; active: boolean; delay?: number }) {
  const src = playbackId && config.bunnyCdnHost ? `https://${config.bunnyCdnHost}/${playbackId}/playlist.m3u8` : null;
  const [show, setShow] = useState(false);
  const player = useVideoPlayer(src, (p) => { p.muted = true; p.loop = true; });

  useEffect(() => {
    if (!src || !active) { player.pause(); return; }
    const t = setTimeout(() => { player.play(); setShow(true); }, delay);
    return () => { clearTimeout(t); player.pause(); setShow(false); };
  }, [src, active, delay, player]);

  if (!src || !active || !show) return null;
  return (
    <Animated.View entering={FadeIn.duration(700)} exiting={FadeOut.duration(300)} style={StyleSheet.absoluteFill} pointerEvents="none">
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} allowsPictureInPicture={false} />
    </Animated.View>
  );
}
