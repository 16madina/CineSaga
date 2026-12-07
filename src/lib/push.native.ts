import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { supabase } from './supabase';

// notification reçue pendant que l'app est ouverte : on l'affiche quand même
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Demande l'autorisation, récupère le jeton Expo et l'enregistre sur le compte connecté */
export async function registerPush(): Promise<void> {
  try {
    if (!Device.isDevice) return; // le simulateur ne reçoit pas de push
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Ciné Saga', importance: Notifications.AndroidImportance.HIGH, lightColor: '#D9B77C' });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.rpc('register_push_token', { p_token: token, p_platform: Platform.OS });
  } catch (e) {
    console.warn('push', e); // Expo Go Android ne gère pas les push : il faut la build EAS
  }
}

/** Toucher une notification ouvre l'écran concerné */
export function listenPushTaps(): () => void {
  const open = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string') setTimeout(() => router.push(url as any), 300);
  };
  Notifications.getLastNotificationResponseAsync().then(open).catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
