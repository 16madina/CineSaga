import React, { useEffect, useState } from 'react';
import { View, TextInput, Pressable, Switch, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { colors, fonts, space, radius, config } from '../../theme';
import { T, Glass, GoldButton, GhostButton, Chip, Screen, ScreenHeader, tap } from '../../components/ui';
import { useStore } from '../../store';
import { categories } from '../../data';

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

function Upload({ icon, label, hint, done, onPress }: { icon: any; label: string; hint: string; done: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ marginBottom: space.md }}>
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: done ? colors.gold : colors.goldBorder, padding: space.xl, alignItems: 'center', gap: 6, backgroundColor: 'rgba(217,183,124,0.04)' }}>
        <Ionicons name={done ? 'checkmark-circle' : icon} size={30} color={colors.gold} />
        <T v="label">{done ? `${label} — importé` : label}</T>
        <T v="caption">{hint}</T>
      </View>
    </Pressable>
  );
}

export default function CreateProduction() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);
  const [f, setF] = useState({
    title: 'Les Nuits de Treichville', type: 'Série', synopsis: '', genres: ['Drame'] as string[], country: "Côte d'Ivoire", language: 'Français', age: '13+', origin: 'Assistée par IA',
    poster: false, banner: false, trailer: false, promo: false,
    episodes: [{ n: 1, title: 'Le retour', up: true }, { n: 2, title: 'La promesse', up: false }],
    paid: true, freeCount: 3, single: true, full: true, premium: true,
    rights: false, schedule: false,
  });
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  // Sauvegarde automatique du brouillon (simulée)
  useEffect(() => {
    const t = setTimeout(() => setSaved(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })), 800);
    return () => clearTimeout(t);
  }, [f]);

  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / STEPS.length) * 100}%` as any, { duration: 350 }) }));
  const next = () => (step < STEPS.length - 1 ? setStep(step + 1) : null);
  const move = (i: number, d: number) => {
    const eps = [...f.episodes]; const j = i + d; if (j < 0 || j >= eps.length) return;
    [eps[i], eps[j]] = [eps[j], eps[i]]; set({ episodes: eps.map((e, k) => ({ ...e, n: k + 1 })) });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen tint="#2E1E10" header={<ScreenHeader title="Nouvelle production" subtitle={saved ? `Brouillon enregistré à ${saved}` : 'Enregistrement…'} />}>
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
                <Upload icon="image-outline" label="Affiche verticale" hint="2:3 · JPG/PNG · 2000×3000 recommandé" done={f.poster} onPress={() => set({ poster: !f.poster })} />
                <Upload icon="tablet-landscape-outline" label="Bannière horizontale" hint="16:9 · 3840×2160 recommandé" done={f.banner} onPress={() => set({ banner: !f.banner })} />
                <Upload icon="film-outline" label="Bande-annonce" hint="MP4/MOV · 3 min max" done={f.trailer} onPress={() => set({ trailer: !f.trailer })} />
                <Upload icon="images-outline" label="Images promotionnelles" hint="Jusqu’à 10 images" done={f.promo} onPress={() => set({ promo: !f.promo })} />
              </>
            )}
            {step === 2 && (
              <>
                <Upload icon="cloud-upload-outline" label="Importer vos vidéos" hint="MP4, MOV — jusqu’à 10 Go par fichier"
                  done={false} onPress={() => set({ episodes: [...f.episodes, { n: f.episodes.length + 1, title: `Épisode ${f.episodes.length + 1}`, up: true }] })} />
                {f.episodes.map((e, i) => (
                  <Glass key={`${e.n}-${e.title}`} style={{ flexDirection: 'row', alignItems: 'center', padding: space.md, gap: 12, marginBottom: 10 }}>
                    <View style={{ width: 64, height: 40, borderRadius: 8, backgroundColor: '#3A2418', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={e.up ? 'checkmark' : 'cloud-upload-outline'} size={18} color={colors.gold} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <T v="label">Ép. {e.n} · {e.title}</T>
                      <T v="caption">{e.up ? 'Prêt · sous-titres FR' : 'Encodage… 64 %'}</T>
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
              <GoldButton label={f.schedule ? 'Programmer et soumettre' : 'Soumettre pour validation'} icon="send"
                onPress={() => { if (!f.rights) return s.showToast('Confirmez vos droits de diffusion'); s.showToast('Production soumise à la modération'); router.back(); }} />
            )}
            <View style={{ flexDirection: 'row', gap: space.md }}>
              {step > 0 && <GhostButton label="Retour" style={{ flex: 1 }} onPress={() => setStep(step - 1)} />}
              <GhostButton label="Brouillon" icon="save-outline" style={{ flex: 1 }} onPress={() => { s.showToast('Brouillon enregistré'); router.back(); }} />
            </View>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
