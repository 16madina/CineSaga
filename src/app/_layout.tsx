import { Platform } from 'react-native';
import React, { useEffect, useState } from 'react';
import * as ScreenOrientation from 'expo-screen-orientation';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, PlayfairDisplay_700Bold_Italic, PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { StoreProvider } from '../store';
import { CatalogProvider, useCatalog } from '../catalog';
import { Toast } from '../components/ui';
import { IntroSplash } from '../components/IntroSplash';
import { colors } from '../theme';

export default function RootLayout() {
  // L'app reste en portrait ; seul le lecteur vidéo autorise la rotation
  useEffect(() => { ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {}); }, []);
  // lien « Gérer mon compte » depuis l'app : on arrive directement sur la boutique, sans l'animation
  const [intro, setIntro] = useState(() => !(Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname.startsWith('/shop')));
  const [loaded] = useFonts({ PlayfairDisplay_700Bold_Italic, PlayfairDisplay_600SemiBold, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.black }}>
      {/* l'intro démarre tout de suite, pendant le chargement des polices et du catalogue */}
      {loaded && <SafeAreaProvider>
        <CatalogProvider>
        <CatalogGate>
        <StoreProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.black }, animation: 'fade_from_bottom' }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="player/[id]" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
            <Stack.Screen name="auth" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
            <Stack.Screen name="shop" options={{ presentation: 'modal' }} />
          </Stack>
          <Toast />
        </StoreProvider>
        </CatalogGate>
        </CatalogProvider>
      </SafeAreaProvider>}
      {intro && <IntroSplash onDone={() => setIntro(false)} />}
    </GestureHandlerRootView>
  );
}

/** Attend le premier chargement du catalogue (Supabase ou repli local) avant d'afficher l'app */
function CatalogGate({ children }: { children: React.ReactNode }) {
  const { status } = useCatalog();
  if (status === 'loading') return <View style={{ flex: 1, backgroundColor: colors.black }} />;
  return <>{children}</>;
}
