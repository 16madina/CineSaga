// Reçoit les notifications d'encodage de Bunny Stream et met l'épisode à jour.
// URL à coller dans Bunny (Stream › Library › Webhook) : .../functions/v1/bunny-webhook?secret=<BUNNY_WEBHOOK_SECRET>
import { createClient } from 'npm:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const secret = (Deno.env.get('BUNNY_WEBHOOK_SECRET') ?? '').trim();
  const given = (new URL(req.url).searchParams.get('secret') ?? '').trim();
  if (!secret || given !== secret) {
    // journal sans révéler le secret : longueurs seulement
    console.warn(`refus webhook : secret différent (reçu ${given.length} car., attendu ${secret.length} car.)`);
    return new Response('forbidden', { status: 403 });
  }
  const { VideoGuid, Status, VideoLibraryId } = await req.json().catch(() => ({}));
  if (!VideoGuid) return new Response('bad request', { status: 400 });
  const lib = (Deno.env.get('BUNNY_LIBRARY_ID') ?? '').trim();
  if (String(VideoLibraryId) !== lib) {
    console.warn(`refus webhook : bibliothèque ${VideoLibraryId} ≠ ${lib}`);
    return new Response('wrong library', { status: 403 });
  }
  console.log(`webhook ok : vidéo ${VideoGuid} statut ${Status}`);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // 0 file d'attente · 1 traitement · 2 encodage · 3 terminé · 4 qualité disponible · 5 échec · 6 envoyé
  let patch: Record<string, unknown> | null = null;
  if (Status === 1 || Status === 2 || Status === 6) patch = { status: 'encodage', upload_progress: 100 };
  if (Status === 3) {
    const r = await fetch(`https://video.bunnycdn.com/library/${VideoLibraryId}/videos/${VideoGuid}`, { headers: { AccessKey: Deno.env.get('BUNNY_API_KEY')! } });
    const v = r.ok ? await r.json() : {};
    patch = { status: 'pret', playback_id: VideoGuid, duration_sec: Math.round(v.length ?? 0), upload_progress: 100 };
  }
  if (Status === 5) patch = { status: 'erreur' };
  if (patch) await admin.from('episodes').update(patch).eq('video_asset_id', VideoGuid);
  // bande-annonce : prête → on enregistre son identifiant de lecture
  if (Status === 3) await admin.from('productions').update({ trailer_playback_id: VideoGuid }).eq('trailer_asset_id', VideoGuid);
  return new Response('ok');
});
