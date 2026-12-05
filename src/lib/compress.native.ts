// Compression vidéo sur le téléphone (module natif : version EAS uniquement, absent d'Expo Go)
import Constants, { ExecutionEnvironment } from 'expo-constants';

// Expo Go ne contient pas le module natif : on ne tente même pas de le charger (sinon erreur « Nitro Module »)
const IN_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export function canCompress(): boolean {
  if (IN_EXPO_GO) return false;
  try { return !!require('react-native-compressor').Video; } catch { return false; }
}
export async function compressVideo(uri: string, onProgress: (p: number) => void): Promise<string> {
  if (!canCompress()) return uri;
  try {
    const { Video } = require('react-native-compressor');
    return await Video.compress(uri, { compressionMethod: 'auto', maxSize: 1920, minimumFileSizeForCompress: 15 }, onProgress);
  } catch (e) {
    console.warn('compression impossible, envoi de l’original', e);
    return uri;
  }
}
