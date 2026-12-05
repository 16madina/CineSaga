import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import * as Haptics from 'expo-haptics';
import { config } from './theme';
import { supabase } from './lib/supabase';
import { dbIds } from './catalog';
import { productions } from './data';

export type PartnerStatus = 'aucun' | 'en_attente' | 'approuve' | 'actif' | 'refuse' | 'suspendu';
export type CodeResult = 'ok' | 'invalide' | 'expire' | 'deja_utilise';

/** Codes de démonstration (prototype) — en production : table partner_codes vérifiée côté serveur */
const DEMO_CODES: Record<string, CodeResult> = {
  'CINE-2026-STUDIO': 'ok',
  'CINE-EXPIRE-2025': 'expire',
  'CINE-DEJA-UTILISE': 'deja_utilise',
};

type Progress = Record<string, { episode: number; percent: number }>;

interface State {
  partnerStatus: PartnerStatus;
  setPartnerStatus: (s: PartnerStatus) => void;
  activateCode: (code: string) => CodeResult;
  application: Record<string, any> | null;
  submitApplication: (a: Record<string, any>) => void;
  userId: string | null;
  isAdmin: boolean;
  displayName: string;
  email: string;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<boolean>;
  blocked: string[];
  toggleBlock: (producerId: string) => void;
  report: (target: { producerId?: string; productionId?: string }, reason: string) => Promise<void>;
  loggedIn: boolean;
  setLoggedIn: (v: boolean) => void;
  premium: boolean;
  setPremium: (v: boolean) => void;
  isProducer: boolean;
  setProducer: (v: boolean) => void;
  credits: number;
  addCredits: (n: number) => void;
  myList: string[];
  toggleList: (id: string) => void;
  following: string[];
  toggleFollow: (id: string) => void;
  unlocked: string[]; // ids d'épisodes
  unlockEpisode: (episodeId: string) => boolean;
  unlockAll: (episodeIds: string[]) => boolean;
  progress: Progress;
  setProgress: (prodId: string, episode: number, percent: number) => void;
  downloads: string[];
  toggleDownload: (episodeId: string) => void;
  purchases: { id: string; label: string; credits: number; date: string }[];
  toast: string | null;
  showToast: (msg: string) => void;
}

const Ctx = createContext<State>(null as any);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState<PartnerStatus>('aucun');
  const [application, setApplication] = useState<Record<string, any> | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  // rôle administrateur : vérifié par le serveur (fonction is_admin), jamais déduit côté app
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    if (!userId) { setIsAdmin(false); return; }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(data === true), () => setIsAdmin(false));
  }, [userId]);
  const [displayName, setDisplayName] = useState('Invité');
  const [email, setEmail] = useState('');
  const [premium, setPremium] = useState(true);
  const [isProducer, setProducer] = useState(true);
  const [credits, setCredits] = useState(240);
  const [myList, setMyList] = useState(['prix-silence', 'double-vie', 'revanche-aicha', 'coeurs-brises']);
  const [following, setFollowing] = useState<string[]>(['babi-films']);
  const [unlocked, setUnlocked] = useState<string[]>(['secrets-babi-e6']);
  const [downloads, setDownloads] = useState<string[]>(['deuxieme-epouse-e1', 'deuxieme-epouse-e2']);
  const [purchases, setPurchases] = useState<State['purchases']>([
    { id: 'pu1', label: 'Les Secrets de Babi — Épisode 6', credits: 30, date: '2 déc.' },
  ]);
  const [progress, setProg] = useState<Progress>({
    'deuxieme-epouse': { episode: 12, percent: 0.43 },
    'prix-silence': { episode: 1, percent: 0.62 },
    'double-vie': { episode: 9, percent: 0.3 },
    'revanche-aicha': { episode: 22, percent: 0.55 },
    'coeurs-brises': { episode: 25, percent: 1 },
  });
  const [toast, setToast] = useState<string | null>(null);

  /* ── Session Supabase : connexion, profil et données personnelles ── */
  useEffect(() => {
    const apply = async (session: any) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid); setLoggedIn(!!uid); setEmail(session?.user?.email ?? '');
      if (!uid) { setDisplayName('Invité'); return; }
      const [prof, wl, fo, pg, un] = await Promise.all([
        supabase.from('profiles').select('display_name, credits, premium_until, is_producer').eq('id', uid).maybeSingle(),
        supabase.from('watchlist').select('production_id').order('created_at', { ascending: false }),
        supabase.from('follows').select('producer_id'),
        supabase.from('watch_progress').select('production_id, episode_id, position_sec, completed, updated_at').order('updated_at', { ascending: false }),
        supabase.from('unlocks').select('episode_id'),
      ]);
      const slugOf = (m: Map<string, string>, id: string) => [...m].find(([, v]) => v === id)?.[0];
      if (prof.data) {
        setDisplayName(prof.data.display_name || session.user.email?.split('@')[0] || 'Membre');
        setCredits(prof.data.credits);
        setPremium(!!prof.data.premium_until && new Date(prof.data.premium_until) > new Date());
        setProducer(prof.data.is_producer);
      }
      setMyList((wl.data ?? []).map((r) => slugOf(dbIds.production, r.production_id)).filter(Boolean) as string[]);
      setFollowing((fo.data ?? []).map((r) => slugOf(dbIds.producer, r.producer_id)).filter(Boolean) as string[]);
      setUnlocked((un.data ?? []).map((r) => slugOf(dbIds.episode, r.episode_id)).filter(Boolean) as string[]);
      const prog: Progress = {};
      for (const r of pg.data ?? []) {
        const slug = slugOf(dbIds.production, r.production_id); const ep = slugOf(dbIds.episode, r.episode_id);
        if (!slug || !ep || prog[slug]) continue;
        const num = Number(ep.split('-e').pop()); const p = productions.find((x) => x.id === slug);
        const dur = (p?.episodes.find((e) => e.number === num)?.duration ?? 1) * 60;
        prog[slug] = { episode: num, percent: r.completed ? 1 : Math.min(1, r.position_sec / dur) };
      }
      setProg(prog);
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { apply(session); });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => { await supabase.auth.signOut(); };
  // modération (Apple 1.2 / Google UGC) : bloquer un créateur, signaler un contenu
  const [blocked, setBlocked] = useState<string[]>([]);
  const toggleBlock = (id: string) => setBlocked((b) => (b.includes(id) ? b.filter((x) => x !== id) : [...b, id]));
  const report = async (target: { producerId?: string; productionId?: string }, reason: string) => {
    await supabase.from('reports').insert({ target_producer: target.producerId ?? null, target_production: target.productionId ?? null, reason }).then(() => {}, () => {});
  };
  // suppression définitive : fonction SQL delete_my_account (security definer, ne supprime que auth.uid())
  const deleteAccount = async () => {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return false;
    await supabase.auth.signOut().catch(() => {});
    return true;
  };

  const activateCode = (code: string): CodeResult => {
    const r = DEMO_CODES[code.trim().toUpperCase()] ?? 'invalide';
    if (r === 'ok') { setPartnerStatus('actif'); setProducer(true); }
    return r;
  };
  const submitApplication = (a: Record<string, any>) => {
    setApplication({ ...a, submittedAt: new Date().toISOString() }); setPartnerStatus('en_attente');
    if (userId) supabase.from('partner_applications').insert({ data: a }).then(({ error }) => error && console.warn(error));
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setTimeout(() => setToast(null), 2200);
  }, []);

  const toggleList = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setMyList((l) => {
      const has = l.includes(id);
      showToast(has ? 'Retiré de Ma liste' : 'Ajouté à Ma liste');
      const pid = dbIds.production.get(id);
      if (userId && pid) (has
        ? supabase.from('watchlist').delete().eq('user_id', userId).eq('production_id', pid)
        : supabase.from('watchlist').insert({ user_id: userId, production_id: pid })).then(({ error }) => error && console.warn(error));
      return has ? l.filter((x) => x !== id) : [id, ...l];
    });
  };

  const toggleFollow = (id: string) => {
    setFollowing((l) => {
      const has = l.includes(id);
      showToast(has ? 'Vous ne suivez plus ce producteur' : 'Producteur suivi');
      const prid = dbIds.producer.get(id);
      if (userId && prid) (has
        ? supabase.from('follows').delete().eq('user_id', userId).eq('producer_id', prid)
        : supabase.from('follows').insert({ user_id: userId, producer_id: prid })).then(({ error }) => error && console.warn(error));
      return has ? l.filter((x) => x !== id) : [...l, id];
    });
  };

  const today = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  const unlockEpisode = (episodeId: string) => {
    if (credits < config.creditPerEpisode) return false;
    setCredits((c) => c - config.creditPerEpisode);
    setUnlocked((u) => [...u, episodeId]);
    const eid = dbIds.episode.get(episodeId);
    if (userId && eid) supabase.rpc('unlock_episode', { p_episode: eid }).then(({ data, error }) => {
      if (error || data === false) { showToast('Déblocage refusé par le serveur'); setUnlocked((u) => u.filter((x) => x !== episodeId)); }
    });
    setPurchases((p) => [{ id: `pu${Date.now()}`, label: `Épisode ${episodeId.split('-e')[1]} débloqué`, credits: config.creditPerEpisode, date: today }, ...p]);
    showToast('Épisode débloqué');
    return true;
  };

  const unlockAll = (ids: string[]) => {
    const cost = Math.round(ids.length * config.creditPerEpisode * (1 - config.seriesUnlockDiscount));
    if (credits < cost) return false;
    setCredits((c) => c - cost);
    setUnlocked((u) => [...new Set([...u, ...ids])]);
    setPurchases((p) => [{ id: `pu${Date.now()}`, label: 'Série complète débloquée', credits: cost, date: today }, ...p]);
    showToast('Série complète débloquée');
    return true;
  };

  const toggleDownload = (id: string) => {
    setDownloads((d) => {
      const has = d.includes(id);
      showToast(has ? 'Téléchargement supprimé' : 'Téléchargement terminé');
      return has ? d.filter((x) => x !== id) : [...d, id];
    });
  };

  return (
    <Ctx.Provider
      value={{
        userId, isAdmin, displayName, email, signOut, deleteAccount, blocked, toggleBlock, report, partnerStatus, setPartnerStatus, activateCode, application, submitApplication,
        loggedIn, setLoggedIn, premium, setPremium, isProducer, setProducer,
        credits, addCredits: (n) => { setCredits((c) => c + n); showToast(`+${n} crédits ajoutés`); },
        myList, toggleList, following, toggleFollow, unlocked, unlockEpisode, unlockAll,
        progress, setProgress: (id, episode, percent) => {
          setProg((p) => ({ ...p, [id]: { episode, percent } }));
          const pid = dbIds.production.get(id); const eid = dbIds.episode.get(`${id}-e${episode}`);
          const dur = (productions.find((x) => x.id === id)?.episodes.find((e) => e.number === episode)?.duration ?? 0) * 60;
          if (userId && pid && eid) supabase.from('watch_progress').upsert({
            user_id: userId, production_id: pid, episode_id: eid,
            position_sec: Math.round(percent * dur), completed: percent >= 0.98, updated_at: new Date().toISOString(),
          }).then(({ error }) => error && console.warn(error));
        },
        downloads, toggleDownload, purchases, toast, showToast,
      }}>
      {children}
    </Ctx.Provider>
  );
}

export const useStore = () => useContext(Ctx);
