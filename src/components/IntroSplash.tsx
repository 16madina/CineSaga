import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { FadeOut } from 'react-native-reanimated';
import { colors, fonts } from '../theme';

const SOURCE = require('../../assets/splash/intro.mp4');
const MAX_MS = 8000; // filet de sécurité si la vidéo ne démarre pas

/** Animation d'ouverture Ciné Saga (6 s) : joue une fois au lancement puis s'efface en fondu */
export function IntroSplash({ onDone }: { onDone: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const band = Math.max(0, (H - (W * 16) / 9) / 2); // bandes noires (vidéo 9:16 sur écran plus allongé)
  const done = useRef(false);
  const [skippable, setSkippable] = useState(false);
  const finish = () => { if (!done.current) { done.current = true; onDone(); } };

  const player = useVideoPlayer(Platform.OS === 'web' ? null : SOURCE, (p) => {
    p.loop = false;
    p.muted = Platform.OS === 'web'; // le web bloque la lecture automatique avec le son
    p.play();
  });

  useEffect(() => {
    const end = player.addListener('playToEnd', finish);
    const err = player.addListener('statusChange', ({ status }) => {
      if (status === 'error') finish();
      // web : l'ordre play() donné à la création arrive avant que la balise <video> existe → on relance ici
      if (status === 'readyToPlay' && !player.playing) player.play();
    });
    const t1 = setTimeout(() => setSkippable(true), 1500);
    const t2 = setTimeout(finish, MAX_MS);
    return () => { end.remove(); err.remove(); clearTimeout(t1); clearTimeout(t2); };
  }, [player]);

  return (
    <Animated.View exiting={FadeOut.duration(450)} style={[StyleSheet.absoluteFill, { backgroundColor: colors.black, zIndex: 1000 }]}>
      {Platform.OS === 'web'
        ? React.createElement('video', {
            src: typeof SOURCE === 'string' ? SOURCE : (SOURCE as any).uri ?? SOURCE,
            autoPlay: true, muted: true, playsInline: true,
            onEnded: finish, onError: finish,
            style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center', background: colors.black },
          })
        : <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} allowsPictureInPicture={false} />}
      {band > 0 && (
        <>
          <LinearGradient pointerEvents="none" colors={[colors.black, 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: band - 2, left: 0, right: 0, height: 60 }} />
          <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0)', colors.black]} style={{ position: 'absolute', bottom: band - 2, left: 0, right: 0, height: 60 }} />
        </>
      )}
      {skippable && (
        <Pressable onPress={finish} hitSlop={12} style={{ position: 'absolute', right: 20, bottom: 50, paddingHorizontal: 14, height: 32, borderRadius: 16, justifyContent: 'center', backgroundColor: 'rgba(9,9,11,0.45)', borderWidth: 1, borderColor: 'rgba(217,183,124,0.4)' }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.85)' }}>Passer</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}
