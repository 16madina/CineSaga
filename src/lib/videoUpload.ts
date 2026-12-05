/**
 * Envoi des vidéos du Studio :
 *  1. le créateur choisit ses fichiers (galerie / explorateur) ;
 *  2. sur téléphone (version EAS), la vidéo est compressée avant l'envoi (react-native-compressor) —
 *     dans Expo Go et sur le web, ce module natif n'existe pas : on envoie l'original ;
 *  3. l'envoi part directement chez Bunny Stream (protocole TUS, reprise possible), autorisé par
 *     la fonction serveur bunny-upload ; Bunny prépare ensuite les qualités de lecture (240p → 1080p).
 */
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as tus from 'tus-js-client';
import { supabase } from './supabase';

export type PickedVideo = { uri: string; name: string; sizeMb: number; durationSec: number; file?: File };

export async function pickVideos(): Promise<PickedVideo[]> {
  if (Platform.OS !== 'web') {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return [];
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: true, quality: 1, videoExportPreset: ImagePicker.VideoExportPreset.Passthrough });
  if (r.canceled) return [];
  return r.assets.map((a, i) => ({
    uri: a.uri,
    name: a.fileName ?? `video-${i + 1}.mp4`,
    sizeMb: Math.round(((a.fileSize ?? a.file?.size ?? 0) / 1048576) * 10) / 10,
    durationSec: Math.round((a.duration ?? 0) / 1000),
    file: a.file,
  }));
}

export { canCompress, compressVideo } from './compress';

/** Envoie la vidéo d'un épisode chez Bunny Stream. onProgress reçoit 0 → 1. */
export async function uploadEpisodeVideo(episodeId: string, v: PickedVideo, uri: string, onProgress: (p: number) => void): Promise<void> {
  const { data, error } = await supabase.functions.invoke('bunny-upload', { body: { episode_id: episodeId, size_mb: v.sizeMb } });
  if (error || !data?.videoId) {
    const code = (data as any)?.error ?? (error as any)?.context?.status;
    throw new Error(code === 'bunny_not_configured' || code === 503 ? 'L’hébergement vidéo n’est pas encore configuré.' : 'Envoi refusé par le serveur.');
  }
  const file: any = Platform.OS === 'web' ? v.file : { uri, name: v.name, type: 'video/mp4' };
  if (!file) throw new Error('Fichier introuvable.');
  await new Promise<void>((resolve, reject) => {
    const up = new tus.Upload(file, {
      endpoint: data.endpoint,
      retryDelays: [0, 3000, 10000, 30000, 60000],
      chunkSize: 25 * 1024 * 1024,
      headers: { AuthorizationSignature: data.signature, AuthorizationExpire: String(data.expire), VideoId: data.videoId, LibraryId: String(data.libraryId) },
      metadata: { filetype: 'video/mp4', title: v.name },
      onProgress: (sent, total) => onProgress(total ? sent / total : 0),
      onError: (e) => reject(e),
      onSuccess: () => resolve(),
    });
    up.findPreviousUploads().then((prev) => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
  });
}
