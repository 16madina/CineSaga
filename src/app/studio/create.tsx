import React, { useState } from 'react';
import { View, TextInput, Pressable, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { colors, fonts, space, radius, config } from '../../theme';
import { T, Glass, GoldButton, GhostButton, Chip, Screen, ScreenHeader, tap } from '../../components/ui';
import { useStore } from '../../store';
import { categories } from '../../data';
import { supabase } from '../../lib/supabase';
import { Image } from 'expo-image';
import { pickVideos, pickImage, uploadImage, compressVideo, uploadEpisodeVideo, uploadTrailer, canCompress, PickedVideo, PickedImage } from '../../lib/videoUpload';

type Ep = { n: number; title: string; video?: PickedVideo; phase?: 'compression' | 'envoi' | 'ok' | 'erreur'; pct?: number; err?: string };
const TYPE: Record<string, string> = { Film: 'film', 'Série': 'serie', 'Mini-série': 'mini_serie' };
const ORIGIN: Record<string, string> = { Traditionnelle: 'traditionnelle', 'Assistée par IA': 'assistee_ia', 'Générée par IA': 'generee_ia' };
const LANG: Record<string, string> = { 'Français': 'fr', Anglais: 'en', Wolof: 'wo', Bambara: 'bm' };

const STEPS = ['Informations', 'Visuels', 'Épisodes', 'Monétisation', 'Publication'];

function Field({ label, value, onChange, placeholder, multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>{label}</T>
      <Glass radius={radius.md} style={{ paddingHorizontal: 16, paddingVertical: multiline ? 12 : 0 }}>
        <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.ivoryFaint} multiline={multiline}
          style={{ color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, height: multiline ? 100 : 50, textAlignVertical: 'top', paddingTop: multiline ? 0 : 15 }} />
      </Glass>
    </View>
  );
}

function Picker({ label, options, value, onChange, multi }: { label: string; options: readonly string[]; value: string | string[]; onChange: (v: any) => void; multi?: boolean }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>{label}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => {
          const on = multi ? (value as string[]).includes(o) : value === o;
          return <Chip key={o} label={o} active={on} onPress={() => onChange(multi ? (on ? (value as string[]).filter((x) => x !== o) : [...(value as string[]), o]) : o)} />;
        })}
      </View>
    </View>
  );
}

function Upload({ icon, label, hint, done, onPress, preview, ratio, status }: { icon: any; label: string; hint: string; done: boolean; onPress: () => void; preview?: string; ratio?: number; status?: string }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ marginBottom: space.md }}>
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: done ? colors.gold : colors.goldBorder, padding: preview ? space.md : space.xl, alignItems: 'center', gap: 6, backgroundColor: 'rgba(217,183,124,0.04)' }}>
        {preview
          ? <Image source={{ uri: preview }} style={{ width: ratio && ratio > 1 ? '100%' : 140, aspectRatio: ratio ?? 2 / 3, borderRadius: radius.md }} contentFit="cover" />
          : <Ionicons name={done ? 'checkmark-circle' : icon} size={30} color={colors.gold} />}
        <T v="label">{done ? `${label} — choisie · toucher pour changer` : label}</T>
        <T v="caption">{status ?? hint}</T>
      </View>
    </Pressable>
  );
}

export default function CreateProduction() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  const [f, setF] = useState({
    title: '', type: 'Série', synopsis: '', genres: ['Drame'] as string[], country: "Côte d'Ivoire", language: 'Français', age: '13+', origin: 'Assistée par IA',
    poster: null as PickedImage | null, banner: null as PickedImage | null, trailer: null as PickedVideo | null, posterHasTitle: true,
    episodes: [] as Ep[],
    paid: true, freeCount: 3, single: true, full: true, premium: true,
    rights: false, schedule: false,
  });
  const set = (patch: Partial<typeof f>) => { setSaved(null); setF((x) => ({ ...x, ...patch })); };

  const [busy, setBusy] = useState(false);
  const [tStatus, setTStatus] = useState<string | null>(null);
  const patchEp = (i: number, p: Partial<Ep>) => setF((x) => ({ ...x, episodes: x.episodes.map((e, k) => (k === i ? { ...e, ...p } : e)) }));

  const addVideos = async () => {
    const vids = await pickVideos();
    if (!vids.length) return;
    setF((x) => ({ ...x, episodes: [...x.episodes, ...vids.map((v, k) => ({ n: x.episodes.length + k + 1, title: v.name.replace(/\.[^.]+$/, ''), video: v }))] }));
  };

  /** Crée la production + épisodes en base, puis compresse et envoie chaque vidéo chez Bunny Stream */
  const save = async (status: 'brouillon' | 'soumise') => {
    if (busy) return;
    if (!s.loggedIn) { s.showToast('Connectez-vous pour enregistrer votre production'); router.push('/auth'); return; }
    if (!f.title.trim()) { setStep(0); return s.showToast('Donnez un titre à votre production'); }
    if (status === 'soumise' && !f.rights) return s.showToast('Confirmez vos droits de diffusion');
    if (status === 'soumise' && !f.episodes.some((e) => e.video)) { setStep(2); return s.showToast('Ajoutez au moins une vidéo'); }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc('studio_create_production', { p: {
        title: f.title.trim(), synopsis: f.synopsis, type: TYPE[f.type] ?? 'serie', origin: ORIGIN[f.origin] ?? 'traditionnelle',
        genres: f.genres, country: f.country, language: LANG[f.language] ?? 'fr', age_rating: f.age,
        is_free: !f.paid, free_episodes: f.paid ? f.freeCount : 0, premium: f.premium, rights: f.rights, status,
        channel_name: s.displayName, episodes: f.episodes.map((e) => ({ title: e.title })), poster_has_title: f.posterHasTitle,
      } });
      if (error) {
        console.warn('studio_create_production', error);
        throw new Error(/not authenticated/.test(error.message) ? 'Session expirée : reconnectez-vous.'
          : /partner/.test(error.message) ? 'Votre Studio n’est pas encore activé (code partenaire requis).'
          : `Enregistrement impossible : ${error.message}`);
      }
      setSaved(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
      const ids: string[] = data.episode_ids ?? [];
      let failed = 0;
      // visuels : affiche et bannière dans le stockage, bande-annonce chez Bunny Stream
      try {
        const urls: Record<string, string> = {};
        if (f.poster) urls.poster_url = await uploadImage(data.producer_id, data.production_id, 'poster', f.poster);
        if (f.banner) urls.banner_url = await uploadImage(data.producer_id, data.production_id, 'banner', f.banner);
        if (Object.keys(urls).length) await supabase.from('productions').update(urls).eq('id', data.production_id);
      } catch { failed++; s.showToast('Une image n’a pas pu être envoyée'); }
      if (f.trailer) {
        try {
          setTStatus('compression…');
          const uri = await compressVideo(f.trailer.uri, (p) => setTStatus(`compression ${Math.round(p * 100)} %`));
          await uploadTrailer(data.production_id, f.trailer, uri, (p) => setTStatus(`envoi ${Math.round(p * 100)} %`));
          setTStatus('envoyée');
        } catch { failed++; setTStatus('échec de l’envoi'); }
      }
      for (let i = 0; i < f.episodes.length; i++) {
        const e = f.episodes[i]; if (!e.video || !ids[i]) continue;
        try {
          patchEp(i, { phase: 'compression', pct: 0, err: undefined });
          const uri = await compressVideo(e.video.uri, (p) => patchEp(i, { pct: p }));
          patchEp(i, { phase: 'envoi', pct: 0 });
          await uploadEpisodeVideo(ids[i], e.video, uri, (p) => patchEp(i, { pct: p }));
          patchEp(i, { phase: 'ok', pct: 1 });
        } catch (err: any) {
          failed++; patchEp(i, { phase: 'erreur', err: err?.message ?? 'Envoi interrompu' });
        }
      }
      s.showToast(failed ? `${failed} vidéo(s) non envoyée(s)` : status === 'soumise' ? 'Production soumise à la modération' : 'Brouillon enregistré');
      if (!failed) router.replace('/studio/productions');
    } catch (err: any) {
      s.showToast(err?.message ?? 'Erreur');
    } finally { setBusy(false); }
  };

  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / STEPS.length) * 100}%` as any, { duration: 350 }) }));
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : null);
  const move = (i: number, d: number) => {
    const eps = [...f.episodes]; const j = i + d; if (j < 0 || j >= eps.length) return;
    [eps[i], eps[j]] = [eps[j], eps[i]]; set({ episodes: eps.map((e, k) => ({ ...e, n: k + 1 })) });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen tint="#2E1E10" header={<ScreenHeader title="Nouvelle production" subtitle={busy ? 'Envoi en cours — gardez l’app ouverte' : saved ? `Enregistrée à ${saved}` : 'Non enregistrée'} />}>
        <View style={{ paddingHorizontal: space.xl }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <T v="label" style={{ color: colors.gold }}>Étape {step + 1}/{STEPS.length}</T>
            <T v="small">{STEPS[step]}</T>
          </View>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', marginBottom: space.xl }}>
            <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: colors.gold }, bar]} />
          </View>

          <Animated.View key={step} entering={FadeInRight.duration(300)} exiting={FadeOutLeft.duration(200)}>
            {step === 0 && (
              <>
                <Field label="Titre" value={f.title} onChange={(title) => set({ title })} placeholder="Ex. : Les Secrets de Babi" />
                <Picker label="Type" options={['Film', 'Série', 'Mini-série']} value={f.type} onChange={(type) => set({ type })} />
                <Field label="Synopsis" value={f.synopsis} onChange={(synopsis) => set({ synopsis })} placeholder="Décrivez votre histoire…" multiline />
                <Picker label="Genres" multi options={categories.map((c) => c.name)} value={f.genres} onChange={(genres) => set({ genres })} />
                <Picker label="Pays" options={["Côte d'Ivoire", 'Sénégal', 'Mali', 'Cameroun', 'Autre']} value={f.country} onChange={(country) => set({ country })} />
                <Picker label="Langue" options={['Français', 'Anglais', 'Wolof', 'Bambara']} value={f.language} onChange={(language) => set({ language })} />
                <Picker label="Classification" options={['Tous', '13+', '16+', '18+']} value={f.age} onChange={(age) => set({ age })} />
                <Picker label="Type de production" options={['Traditionnelle', 'Assistée par IA', 'Générée par IA']} value={f.origin} onChange={(origin) => set({ origin })} />
              </>
            )}
            {step === 1 && (
              <>
                <Upload icon="image-outline" label="Affiche verticale" hint="Format 2:3 · JPG ou PNG · 2000×3000 recommandé" done={!!f.poster} preview={f.poster?.uri} ratio={2 / 3}
                  onPress={async () => { const img = await pickImage([2, 3]); if (img) set({ poster: img }); }} />
                {f.poster && (
                  <Pressable onPress={() => set({ posterHasTitle: !f.posterHasTitle })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: space.lg, marginTop: -4 }}>
                    <Ionicons name={f.posterHasTitle ? 'checkbox' : 'square-outline'} size={22} color={colors.gold} />
                    <T v="small" style={{ flex: 1, color: colors.ivoryDim }}>Le titre est déjà écrit sur l’affiche (sinon, Ciné Saga l’ajoute par-dessus)</T>
                  </Pressable>
                )}
                <Upload icon="tablet-landscape-outline" label="Bannière horizontale" hint="Format 16:9 · utilisée sur l’accueil et dans « Continuer à regarder »" done={!!f.banner} preview={f.banner?.uri} ratio={16 / 9}
                  onPress={async () => { const img = await pickImage([16, 9]); if (img) set({ banner: img }); }} />
                <Upload icon="film-outline" label="Bande-annonce" done={!!f.trailer}
                  hint="MP4 ou MOV · 3 min max · jouée en aperçu sur l’accueil et la fiche"
                  status={f.trailer ? `${f.trailer.name} · ${f.trailer.sizeMb} Mo${tStatus ? ` · ${tStatus}` : ''}` : undefined}
                  onPress={async () => { const [v] = await pickVideos(false); if (!v) return; if (v.durationSec > 200) return s.showToast('La bande-annonce doit durer 3 minutes maximum'); set({ trailer: v }); }} />
              </>
            )}
            {step === 2 && (
              <>
                <Upload icon="cloud-upload-outline" label="Importer vos vidéos" hint="MP4, MOV — un fichier par épisode, dans l’ordre"
                  done={false} onPress={addVideos} />
                <T v="caption" style={{ marginBottom: space.md }}>
                  {canCompress() ? 'Vos vidéos seront compressées sur ce téléphone avant l’envoi, puis optimisées pour la lecture.' : 'Vos vidéos seront envoyées en qualité d’origine, puis optimisées pour la lecture (240p à 1080p).'}
                </T>
                {f.episodes.map((e, i) => (
                  <Glass key={`${e.n}-${e.title}`} style={{ flexDirection: 'row', alignItems: 'center', padding: space.md, gap: 12, marginBottom: 10 }}>
                    <View style={{ width: 64, height: 40, borderRadius: 8, backgroundColor: '#3A2418', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={e.phase === 'ok' ? 'checkmark' : e.phase === 'erreur' ? 'alert-circle-outline' : e.video ? 'film-outline' : 'cloud-upload-outline'} size={18} color={e.phase === 'erreur' ? colors.danger : colors.gold} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <T v="label" numberOfLines={1}>Ép. {e.n} · {e.title}</T>
                      <T v="caption" style={e.phase === 'erreur' ? { color: colors.danger } : undefined}>
                        {e.phase === 'compression' ? `Compression… ${Math.round((e.pct ?? 0) * 100)} %`
                          : e.phase === 'envoi' ? `Envoi… ${Math.round((e.pct ?? 0) * 100)} %`
                          : e.phase === 'ok' ? 'Envoyée · optimisation en cours'
                          : e.phase === 'erreur' ? e.err
                          : e.video ? `${e.video.sizeMb} Mo${e.video.durationSec ? ` · ${Math.floor(e.video.durationSec / 60)} min ${e.video.durationSec % 60} s` : ''}` : 'Aucune vidéo'}
                      </T>
                      {(e.phase === 'compression' || e.phase === 'envoi') && (
                        <View style={{ height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 6 }}>
                          <View style={{ height: 3, borderRadius: 2, backgroundColor: colors.gold, width: `${Math.round((e.pct ?? 0) * 100)}%` }} />
                        </View>
                      )}
                    </View>
                    <Pressable hitSlop={6} onPress={() => move(i, -1)}><Ionicons name="chevron-up" size={20} color={colors.ivoryDim} /></Pressable>
                    <Pressable hitSlop={6} onPress={() => move(i, 1)}><Ionicons name="chevron-down" size={20} color={colors.ivoryDim} /></Pressable>
                    <Pressable hitSlop={6} onPress={() => set({ episodes: f.episodes.filter((_, k) => k !== i).map((x, k) => ({ ...x, n: k + 1 })) })}><Ionicons name="trash-outline" size={18} color={colors.danger} /></Pressable>
                  </Glass>
                ))}
              </>
            )}
            {step === 3 && (
              <>
                <Picker label="Accès" options={['Gratuite', 'Payante']} value={f.paid ? 'Payante' : 'Gratuite'} onChange={(v) => set({ paid: v === 'Payante' })} />
                {f.paid && (
                  <>
                    <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>Épisodes gratuits</T>
                    <Glass style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: space.md, marginBottom: space.lg }}>
                      <Pressable onPress={() => set({ freeCount: Math.max(0, f.freeCount - 1) })}><Ionicons name="remove-circle-outline" size={28} color={colors.gold} /></Pressable>
                      <T v="h2">{f.freeCount}</T>
                      <Pressable onPress={() => set({ freeCount: f.freeCount + 1 })}><Ionicons name="add-circle-outline" size={28} color={colors.gold} /></Pressable>
                    </Glass>
                    {([['single', 'Déblocage par épisode', `${config.creditPerEpisode} crédits / épisode`], ['full', 'Déblocage de la série complète', `Remise de ${config.seriesUnlockDiscount * 100} %`], ['premium', 'Catalogue Premium', 'Partage des revenus d’abonnement']] as const).map(([k, t, sub]) => (
                      <Glass key={k} style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, marginBottom: 10 }}>
                        <View style={{ flex: 1 }}><T v="label">{t}</T><T v="caption">{sub}</T></View>
                        <Switch value={f[k]} onValueChange={(v) => set({ [k]: v } as any)} trackColor={{ true: colors.gold, false: 'rgba(255,255,255,0.15)' }} thumbColor={colors.ivory} />
                      </Glass>
                    ))}
                    <T v="caption" style={{ marginTop: 6 }}>Commission plateforme : {config.platformCommission * 100} % (configurable)</T>
                  </>
                )}
              </>
            )}
            {step === 4 && (
              <>
                <Glass style={{ padding: space.lg, marginBottom: space.lg }}>
                  <T v="display" style={{ fontSize: 26, lineHeight: 30 }}>{f.title || 'Sans titre'}</T>
                  <T v="caption" style={{ marginTop: 4 }}>{f.type} · {f.genres.join(', ')} · {f.age} · {f.origin}</T>
                  <T v="small" style={{ marginTop: 10, color: colors.ivoryDim }}>{f.episodes.length} épisode(s) · {f.paid ? `${f.freeCount} gratuits puis payant` : 'Gratuite'}</T>
                </Glass>
                <Pressable onPress={() => set({ schedule: !f.schedule })}>
                  <Glass style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, marginBottom: 10, gap: 12 }}>
                    <Ionicons name="calendar-outline" size={20} color={colors.gold} />
                    <View style={{ flex: 1 }}><T v="label">Programmer la publication</T><T v="caption">{f.schedule ? 'Vendredi 12 déc. à 20 h 00' : 'Publication dès validation'}</T></View>
                    <Ionicons name={f.schedule ? 'checkbox' : 'square-outline'} size={22} color={colors.gold} />
                  </Glass>
                </Pressable>
                <Pressable onPress={() => set({ rights: !f.rights })}>
                  <Glass style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: 12, borderColor: f.rights ? colors.goldBorder : colors.glassBorder }}>
                    <Ionicons name={f.rights ? 'checkbox' : 'square-outline'} size={22} color={colors.gold} />
                    <T v="small" style={{ flex: 1 }}>Je certifie détenir tous les droits nécessaires à la diffusion de cette production (images, musique, voix, modèles IA).</T>
                  </Glass>
                </Pressable>
              </>
            )}
          </Animated.View>

          <View style={{ marginTop: space.xl, gap: space.md }}>
            {step < STEPS.length - 1 ? (
              <GoldButton label="Continuer" icon="arrow-forward" onPress={next} />
            ) : (
              <GoldButton label={busy ? 'Envoi en cours…' : f.schedule ? 'Programmer et soumettre' : 'Soumettre pour validation'} icon="send"
                onPress={() => save('soumise')} />
            )}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              {step > 0 && <GhostButton label="Retour" style={{ flex: 1 }} onPress={() => setStep(step - 1)} />}
              <GhostButton label={busy ? 'Envoi…' : 'Brouillon'} icon="save-outline" style={{ flex: 1 }} onPress={() => save('brouillon')} />
            </View>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
