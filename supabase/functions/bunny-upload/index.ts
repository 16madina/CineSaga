// Autorise un créateur à envoyer la vidéo d'un de SES épisodes directement chez Bunny Stream (TUS).
// Secrets requis (Supabase › Edge Functions › Secrets) : BUNNY_LIBRARY_ID, BUNNY_API_KEY
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const LIB = Deno.env.get('BUNNY_LIBRARY_ID'); const KEY = Deno.env.get('BUNNY_API_KEY');
  if (!LIB || !KEY) return json({ error: 'bunny_not_configured' }, 503);

  const url = Deno.env.get('SUPABASE_URL')!;
  const user = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: { user: u } } = await user.auth.getUser();
  if (!u) return json({ error: 'not_authenticated' }, 401);

  const { episode_id, size_mb } = await req.json().catch(() => ({}));
  const { data: ep } = await admin.from('episodes').select('id, number, title, video_asset_id, productions(title, producers(owner_id))').eq('id', episode_id).maybeSingle();
  // deno-lint-ignore no-explicit-any
  const owner = (ep as any)?.productions?.producers?.owner_id;
  if (!ep || owner !== u.id) return json({ error: 'forbidden' }, 403);

  // une vidéo Bunny par épisode (on réutilise celle déjà créée si l'envoi est repris)
  let guid = ep.video_asset_id as string | null;
  if (!guid) {
    // deno-lint-ignore no-explicit-any
    const title = `${(ep as any).productions?.title ?? 'Ciné Saga'} — Ép. ${ep.number} ${ep.title ?? ''}`.trim();
    const r = await fetch(`https://video.bunnycdn.com/library/${LIB}/videos`, { method: 'POST', headers: { AccessKey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ title }) });
    if (!r.ok) return json({ error: 'bunny_create_failed', detail: await r.text() }, 502);
    guid = (await r.json()).guid as string;
  }
  await admin.from('episodes').update({ video_asset_id: guid, status: 'import', upload_progress: 0, source_size_mb: size_mb ?? null }).eq('id', ep.id);

  const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${LIB}${KEY}${expire}${guid}`));
  const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return json({ endpoint: 'https://video.bunnycdn.com/tusupload', libraryId: LIB, videoId: guid, expire, signature });
});
