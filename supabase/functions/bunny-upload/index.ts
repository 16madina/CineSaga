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

  const { episode_id, production_id, kind, size_mb } = await req.json().catch(() => ({}));
  // l'administratrice peut envoyer et resynchroniser les vidéos de toutes les productions
  const { data: adm } = await admin.from('admins').select('user_id').eq('user_id', u.id).maybeSingle();
  const isAdmin = !!adm;

  // resynchronisation : interroge Bunny sur les vidéos du créateur encore « non prêtes » (signal perdu, etc.)
  if (kind === 'sync') {
    const q = admin.from('productions').select('id, trailer_asset_id, trailer_playback_id, producers!inner(owner_id), episodes(id, video_asset_id, status)');
    const { data: prs } = isAdmin ? await q : await q.eq('producers.owner_id', u.id);
    const status = async (guid: string) => {
      const r = await fetch(`https://video.bunnycdn.com/library/${LIB}/videos/${guid}`, { headers: { AccessKey: KEY } });
      return r.ok ? await r.json() : null;
    };
    let updated = 0;
    // deno-lint-ignore no-explicit-any
    for (const pr of (prs ?? []) as any[]) {
      if (pr.trailer_asset_id && !pr.trailer_playback_id) {
        const v = await status(pr.trailer_asset_id);
        if (v?.status === 3 || v?.status === 4) { await admin.from('productions').update({ trailer_playback_id: pr.trailer_asset_id }).eq('id', pr.id); updated++; }
      }
      for (const ep of pr.episodes ?? []) {
        if (!ep.video_asset_id || ep.status === 'pret') continue;
        const v = await status(ep.video_asset_id);
        if (!v) continue;
        const patch = v.status === 3 || v.status === 4 ? { status: 'pret', playback_id: ep.video_asset_id, duration_sec: Math.round(v.length ?? 0), upload_progress: 100 }
          : v.status === 5 ? { status: 'erreur' } : v.status >= 1 ? { status: 'encodage' } : null;
        if (patch && patch.status !== ep.status) { await admin.from('episodes').update(patch).eq('id', ep.id); updated++; }
      }
    }
    return json({ updated });
  }

  // deux cas : la vidéo d'un épisode, ou la bande-annonce d'une production — toujours une production du créateur
  let guid: string | null = null; let title = 'Ciné Saga';
  // deno-lint-ignore no-explicit-any
  const mkVideo = async (t: string) => {
    const r = await fetch(`https://video.bunnycdn.com/library/${LIB}/videos`, { method: 'POST', headers: { AccessKey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: t }) });
    if (!r.ok) throw new Error(await r.text());
    return (await r.json()).guid as string;
  };
  try {
    if (kind === 'trailer') {
      const { data: pr } = await admin.from('productions').select('id, title, trailer_asset_id, producers(owner_id)').eq('id', production_id).maybeSingle();
      // deno-lint-ignore no-explicit-any
      if (!pr || ((pr as any).producers?.owner_id !== u.id && !isAdmin)) return json({ error: 'forbidden' }, 403);
      title = `${pr.title} — Bande-annonce`;
      guid = pr.trailer_asset_id ?? await mkVideo(title);
      await admin.from('productions').update({ trailer_asset_id: guid }).eq('id', pr.id);
    } else {
      const { data: ep } = await admin.from('episodes').select('id, number, title, video_asset_id, productions(title, producers(owner_id))').eq('id', episode_id).maybeSingle();
      // deno-lint-ignore no-explicit-any
      if (!ep || ((ep as any).productions?.producers?.owner_id !== u.id && !isAdmin)) return json({ error: 'forbidden' }, 403);
      // deno-lint-ignore no-explicit-any
      title = `${(ep as any).productions?.title ?? 'Ciné Saga'} — Ép. ${ep.number} ${ep.title ?? ''}`.trim();
      guid = ep.video_asset_id ?? await mkVideo(title);
      await admin.from('episodes').update({ video_asset_id: guid, status: 'import', upload_progress: 0, source_size_mb: size_mb ?? null }).eq('id', ep.id);
    }
  } catch (e) {
    return json({ error: 'bunny_create_failed', detail: String(e) }, 502);
  }

  const expire = Math.floor(Date.now() / 1000) + 6 * 3600;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${LIB}${KEY}${expire}${guid}`));
  const signature = [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return json({ endpoint: 'https://video.bunnycdn.com/tusupload', libraryId: LIB, videoId: guid, expire, signature, title });
});
