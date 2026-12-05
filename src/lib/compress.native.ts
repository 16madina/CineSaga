// Compression vidéo sur le téléphone (module natif : version EAS uniquement, absent d'Expo Go)
export function canCompress(): boolean {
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
