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

async function allowed() {
  if (Platform.OS === 'web') return true;
  return (await ImagePicker.requestMediaLibraryPermissionsAsync()).granted;
}

export async function pickVideos(multiple = true): Promise<PickedVideo[]> {
  if (!(await allowed())) return [];
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: multiple, orderedSelection: true, selectionLimit: multiple ? 0 : 1, quality: 1, videoExportPreset: ImagePicker.VideoExportPreset.Passthrough });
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

export type PickedImage = { uri: string; width: number; height: number; mime: string; file?: File };

/** Choisit une image (affiche 2:3 ou bannière 16:9), recadrage proposé sur téléphone */
export async function pickImage(aspect: [number, number]): Promise<PickedImage | null> {
  if (!(await allowed())) return null;
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: Platform.OS !== 'web', aspect, quality: 0.9 });
  if (r.canceled || !r.assets[0]) return null;
  const a = r.assets[0];
  return { uri: a.uri, width: a.width, height: a.height, mime: a.mimeType ?? 'image/jpeg', file: a.file };
}

/** Envoie une image dans un dossier de stockage (avatars/<utilisateur> ou posters/<chaîne>) et renvoie son adresse publique */
export async function uploadToBucket(bucket: 'avatars' | 'posters', folder: string, name: string, img: PickedImage): Promise<string> {
  const ext = img.mime.includes('png') ? 'png' : img.mime.includes('webp') ? 'webp' : 'jpg';
  const path = `${folder}/${name}-${Date.now()}.${ext}`;
  const body = Platform.OS === 'web' && img.file ? img.file : await (await fetch(img.uri)).arrayBuffer();
  const { error } = await supabase.storage.from(bucket).upload(path, body, { contentType: img.mime, upsert: true });
  if (error) throw new Error('Envoi de l’image impossible.');
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

/** Envoie une image dans le stockage Supabase (dossier de la chaîne) et renvoie son adresse publique */
export async function uploadImage(producerId: string, productionId: string, kind: 'poster' | 'banner', img: PickedImage): Promise<string> {
  const ext = img.mime.includes('png') ? 'png' : img.mime.includes('webp') ? 'webp' : 'jpg';
  const path = `${producerId}/${productionId}-${kind}-${Date.now()}.${ext}`;
  const body = Platform.OS === 'web' && img.file ? img.file : await (await fetch(img.uri)).arrayBuffer();
  const { error } = await supabase.storage.from('posters').upload(path, body, { contentType: img.mime, upsert: true });
  if (error) throw new Error('Envoi de l’image impossible.');
  return supabase.storage.from('posters').getPublicUrl(path).data.publicUrl;
}

/** Envoie la vidéo d'un épisode chez Bunny Stream. onProgress reçoit 0 → 1. */
export async function uploadEpisodeVideo(episodeId: string, v: PickedVideo, uri: string, onProgress: (p: number) => void): Promise<void> {
  return uploadToBunny({ episode_id: episodeId, size_mb: v.sizeMb }, v, uri, onProgress);
}

/** Envoie la bande-annonce d'une production chez Bunny Stream. */
export async function uploadTrailer(productionId: string, v: PickedVideo, uri: string, onProgress: (p: number) => void): Promise<void> {
  return uploadToBunny({ production_id: productionId, kind: 'trailer', size_mb: v.sizeMb }, v, uri, onProgress);
}

async function uploadToBunny(body: Record<string, unknown>, v: PickedVideo, uri: string, onProgress: (p: number) => void): Promise<void> {
  const { data, error } = await supabase.functions.invoke('bunny-upload', { body });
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
      metadata: { filetype: 'video/mp4', title: data.title ?? v.name },
      onProgress: (sent, total) => onProgress(total ? sent / total : 0),
      onError: (e) => reject(e),
      onSuccess: () => resolve(),
    });
    up.findPreviousUploads().then((prev) => { if (prev.length) up.resumeFromPreviousUpload(prev[0]); up.start(); });
  });
}
