import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from './lib/supabase';
import { productions, producers, Production, Producer, Episode, ProductionType, Origin } from './data';
import { config } from './theme';
import { POSTERS } from './posters';

/**
 * Catalogue Ciné Saga chargé depuis Supabase.
 * Les données locales (data.ts) servent de repli hors ligne et fournissent
 * l'habillage visuel (couleurs d'ambiance, motif) par slug.
 */

const TYPE: Record<string, ProductionType> = { film: 'Film', serie: 'Série', mini_serie: 'Mini-série' };
const ORIGIN: Record<string, Origin> = { traditionnelle: 'Traditionnelle', assistee_ia: 'Assistée par IA', generee_ia: 'Générée par IA' };
const LANG: Record<string, string> = { fr: 'Français', en: 'Anglais', wo: 'Wolof', bm: 'Bambara', fon: 'Fon' };
const DEFAULT_PALETTE: [string, string, string] = ['#4A2A1A', '#1A100A', '#09090B'];

type Status = 'loading' | 'remote' | 'offline';
const Ctx = createContext<{ status: Status; version: number; reload: () => void }>({ status: 'loading', version: 0, reload: () => {} });

// id Supabase de chaque production / épisode (les écrans utilisent le slug comme identifiant)
export const dbIds = { production: new Map<string, string>(), episode: new Map<string, string>(), producer: new Map<string, string>() };

async function fetchCatalog() {
  const [prodRes, prRes, epRes, setRes] = await Promise.all([
    supabase.from('productions').select('*').eq('status', 'publiee').order('published_at', { ascending: false }),
    supabase.from('producers').select('*'),
    supabase.from('episodes').select('id, production_id, season, number, title, duration_sec, is_free, playback_id, status').order('number'),
    supabase.from('platform_settings').select('key, value'),
  ]);
  const err = prodRes.error || prRes.error || epRes.error;
  if (err) throw err;

  // réglages plateforme (commission, prix…) — jamais codés en dur
  for (const s of setRes.data ?? []) {
    if (s.key === 'commission_rate') config.platformCommission = Number(s.value);
    if (s.key === 'credits_per_episode') config.creditPerEpisode = Number(s.value);
    if (s.key === 'series_unlock_discount') config.seriesUnlockDiscount = Number(s.value);
    if (s.key === 'currency') config.currency = String(s.value);
    if (s.key === 'bunny_cdn_host') config.bunnyCdnHost = String(s.value).replace(/^https?:\/\//, '').replace(/\/$/, '');
  }

  const localProd = new Map(productions.map((p) => [p.id, p]));
  const localPr = new Map(producers.map((p) => [p.id, p]));
  const prSlug = new Map<string, string>();

  const nextProducers: Producer[] = (prRes.data ?? []).map((r) => {
    prSlug.set(r.id, r.slug);
    dbIds.producer.set(r.slug, r.id);
    const l = localPr.get(r.slug);
    return {
      id: r.slug, name: r.name, country: r.country ?? '', verified: r.verified,
      followers: r.followers_count || l?.followers || 0, bio: r.bio ?? '',
      avatarUrl: r.avatar_url ?? undefined, bannerUrl: r.banner_url ?? undefined,
      palette: l?.palette ?? ['#3A2418', '#D9B77C'],
    };
  });

  const epsByProd = new Map<string, Episode[]>();
  for (const e of epRes.data ?? []) {
    const list = epsByProd.get(e.production_id) ?? [];
    list.push({ id: '', number: e.number, title: e.title, duration: Math.round(e.duration_sec / 60), free: e.is_free, dbId: e.id, playbackId: e.status === 'pret' ? e.playback_id ?? undefined : undefined } as Episode);
    epsByProd.set(e.production_id, list);
  }

  const nextProductions: Production[] = (prodRes.data ?? []).map((r) => {
    dbIds.production.set(r.slug, r.id);
    // visuels envoyés par le créateur depuis le Studio (prioritaires sur les affiches intégrées à l'app)
    if (r.poster_url || r.banner_url) {
      POSTERS[r.slug] = {
        ...POSTERS[r.slug],
        ...(r.poster_url ? { portrait: { uri: r.poster_url } } : {}),
        ...(r.banner_url ? { landscape: { uri: r.banner_url } } : {}),
        hasTitle: r.poster_url ? r.poster_has_title !== false : POSTERS[r.slug]?.hasTitle,
      };
    }
    const l = localProd.get(r.slug);
    const episodes = (epsByProd.get(r.id) ?? [])
      // productions de créateurs (absentes du catalogue intégré) : seuls les épisodes dont la vidéo est prête sont visibles
      // dès qu'une vraie vidéo existe, seuls les épisodes prêts sont visibles (sinon : catalogue de démonstration)
      .filter((e, _i, all) => (l && !all.some((x) => x.playbackId)) || e.playbackId)
      .map((e) => {
        const id = `${r.slug}-e${e.number}`;
        dbIds.episode.set(id, (e as any).dbId);
        return { ...e, id };
      });
    return {
      id: r.slug, trailerPlaybackId: r.trailer_playback_id ?? undefined, trailerStart: Number(r.trailer_preview_start ?? 0), publishedAt: r.published_at ?? r.created_at, title: r.title, tagline: r.tagline ?? '', synopsis: r.synopsis ?? '',
      type: TYPE[r.type] ?? 'Série', genres: r.genres ?? [], year: r.release_year ?? new Date().getFullYear(),
      age: r.age_rating, country: r.country ?? '', languages: (r.languages ?? []).map((c: string) => LANG[c] ?? c),
      origin: ORIGIN[r.origin] ?? 'Traditionnelle', original: r.is_original, free: r.is_free,
      producerId: prSlug.get(r.producer_id) ?? '', rating: Number(r.rating), vertical: r.vertical,
      palette: l?.palette ?? DEFAULT_PALETTE, motif: l?.motif ?? 'film', episodes,
    };
  }).filter((p) => p.episodes.length > 0); // une production sans aucun épisode prêt n'apparaît pas encore

  return { nextProducers, nextProductions };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [version, setVersion] = useState(0);

  const load = async () => {
    try {
      const { nextProducers, nextProductions } = await fetchCatalog();
      if (nextProductions.length) {
        // remplace le catalogue local en place (les écrans lisent ces tableaux)
        producers.splice(0, producers.length, ...nextProducers);
        productions.splice(0, productions.length, ...nextProductions);
      }
      console.log(`[catalogue] Supabase : ${nextProductions.length} productions, ${nextProducers.length} chaînes`);
      setStatus('remote');
    } catch (e) {
      console.warn('[catalogue] hors ligne, données locales utilisées', e);
      setStatus('offline');
    }
    setVersion((v) => v + 1);
  };

  useEffect(() => { load(); }, []);
  // retour dans l'app (après quelques secondes en arrière-plan) : le catalogue est rechargé pour refléter les changements
  useEffect(() => {
    const { AppState } = require('react-native');
    let last = Date.now();
    const sub = AppState.addEventListener('change', (st: string) => {
      if (st === 'active' && Date.now() - last > 5000) load();
      if (st !== 'active') last = Date.now();
    });
    return () => sub.remove();
  }, []);

  return <Ctx.Provider value={{ status, version, reload: load }}>{children}</Ctx.Provider>;
}

export const useCatalog = () => useContext(Ctx);
