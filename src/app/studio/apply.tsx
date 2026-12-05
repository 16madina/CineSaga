import React, { useState } from 'react';
import { View, ScrollView, Text, Pressable, StyleSheet, useWindowDimensions, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming, ZoomIn } from 'react-native-reanimated';
import { ImagePlus, Film, Link2, Square, SquareCheck, ArrowRight, CircleCheck, Hourglass, Upload } from 'lucide-react-native';
import { useStore } from '../../store';
import { colors, fonts } from '../../theme';
import { tap } from '../../components/ui';
import { LiquidGlass, Halo } from '../../components/LiquidGlass';
import { GoldCTA, GlassCTA, StudioHeader, Field, Pick } from '../../components/StudioUI';

const STEPS = ['Informations personnelles', 'Informations professionnelles', 'Portfolio', 'Conditions'];
const GENRES = ['Drame', 'Romance', 'Mystique', 'Horreur', 'Villageois', 'Comédie', 'Action', 'Famille', 'Suspense', 'Historique'];

function UploadTile({ Icon, label, hint, done, onPress }: { Icon: any; label: string; hint: string; done: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ marginBottom: 12 }}>
      <View style={{ borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: done ? colors.gold : 'rgba(217,183,124,0.35)', padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: 'rgba(217,183,124,0.04)' }}>
        {done ? <CircleCheck size={24} strokeWidth={1.6} color={colors.gold} /> : <Icon size={24} strokeWidth={1.5} color={colors.gold} />}
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14.5, color: colors.ivory }}>{done ? `${label} — ajouté` : label}</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.55)', marginTop: 2 }}>{hint}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function Check({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={{ marginBottom: 12 }}>
      <LiquidGlass radius={18} level="subtle" style={{ padding: 16, flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderColor: on ? colors.gold : undefined }}>
        <View>{on ? <SquareCheck size={22} strokeWidth={1.7} color={colors.gold} /> : <Square size={22} strokeWidth={1.5} color="rgba(245,241,233,0.5)" />}</View>
        <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.ivory }}>{label}</Text>
      </LiquidGlass>
    </Pressable>
  );
}

export default function Apply() {
  const { width: W } = useWindowDimensions();
  const s = useStore();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({
    fullName: s.displayName !== 'Invité' ? s.displayName : '', email: s.email, phone: '', country: '',
    studioName: '', logo: false, bio: '', kind: 'Créateur indépendant', origin: 'Traditionnelle', genres: [] as string[], experience: '',
    clip: false, trailer: false, links: '', project: '',
    rights: false, terms: false, rules: false,
  });
  const set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));

  const valid = [
    f.fullName.trim() && /.+@.+\..+/.test(f.email) && f.phone.trim() && f.country.trim(),
    f.studioName.trim() && f.bio.trim() && f.genres.length > 0,
    f.clip || f.trailer || f.links.trim(),
    f.rights && f.terms && f.rules,
  ][step];

  const bar = useAnimatedStyle(() => ({ width: withTiming(`${((step + 1) / STEPS.length) * 100}%` as any, { duration: 350 }) }));

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.black }}>
        <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none"><Halo color="#8A5A14" size={W * 1.8} x={W / 2} y={W * 0.6} opacity={0.4} /></View>
        <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 28 }}>
          <Animated.View entering={ZoomIn.duration(400)} style={{ alignItems: 'center' }}>
            <LiquidGlass radius={44} style={{ width: 88, height: 88, alignItems: 'center', justifyContent: 'center', borderColor: colors.gold }}>
              <View><CircleCheck size={42} strokeWidth={1.4} color={colors.gold} /></View>
            </LiquidGlass>
          </Animated.View>
          <Text style={{ fontFamily: fonts.display, fontSize: 30, color: colors.ivory, textAlign: 'center', marginTop: 22 }}>Candidature envoyée</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: 'rgba(245,241,233,0.75)', textAlign: 'center', marginTop: 10 }}>
            Merci {f.fullName.split(' ')[0]} ! Votre demande pour <Text style={{ color: colors.gold }}>{f.studioName}</Text> a bien été reçue. Vous serez averti par notification et par e-mail dès qu’elle aura été examinée.
          </Text>
          <LiquidGlass radius={18} style={{ marginTop: 24, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View><Hourglass size={20} strokeWidth={1.6} color={colors.gold} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>Statut : en cours d’examen</Text>
              <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.6)' }}>Suivez l’avancement depuis le bouton Studio de votre profil.</Text>
            </View>
          </LiquidGlass>
          <GoldCTA label="Retour au profil" onPress={() => router.replace('/profile')} style={{ marginTop: 26 }} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.black }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none"><Halo color="#6A3A14" size={W * 1.8} x={W} y={0} opacity={0.35} /></View>
      <StudioHeader title="Devenir partenaire" subtitle={`Étape ${step + 1} sur ${STEPS.length} · ${STEPS[step]}`} onBack={() => (step ? setStep(step - 1) : router.back())} />
      <View style={{ height: 3, marginHorizontal: 22, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', marginTop: 6 }}>
        <Animated.View style={[{ height: 3, borderRadius: 2, backgroundColor: colors.gold }, bar]} />
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 22, paddingBottom: 60 }}>
        <Animated.View key={step} entering={FadeInRight.duration(280)} exiting={FadeOutLeft.duration(180)}>
          {step === 0 && (
            <>
              <Field label="Nom et prénom" value={f.fullName} onChange={(v) => set({ fullName: v })} placeholder="Ex. Awa Koné" />
              <Field label="Adresse courriel" value={f.email} onChange={(v) => set({ email: v })} placeholder="vous@exemple.com" keyboardType="email-address" autoCapitalize="none" />
              <Field label="Numéro de téléphone" value={f.phone} onChange={(v) => set({ phone: v })} placeholder="+225 07 00 00 00 00" keyboardType="phone-pad" />
              <Field label="Pays de résidence" value={f.country} onChange={(v) => set({ country: v })} placeholder="Côte d’Ivoire" />
            </>
          )}
          {step === 1 && (
            <>
              <Field label="Nom du créateur ou du studio" value={f.studioName} onChange={(v) => set({ studioName: v })} placeholder="Ex. Babi Films" />
              <UploadTile Icon={ImagePlus} label="Photo de profil ou logo" hint="Carré, 1000 × 1000 px recommandé" done={f.logo} onPress={() => set({ logo: !f.logo })} />
              <Field label="Présentation" value={f.bio} onChange={(v) => set({ bio: v })} placeholder="Votre univers, vos thèmes, vos ambitions…" multiline />
              <Text style={st.label}>Vous êtes</Text>
              <View style={st.row}>{['Créateur indépendant', 'Maison de production'].map((k) => <Pick key={k} label={k} on={f.kind === k} onPress={() => set({ kind: k })} />)}</View>
              <Text style={st.label}>Type de production</Text>
              <View style={st.row}>{['Traditionnelle', 'Assistée par IA', 'Générée par IA'].map((k) => <Pick key={k} label={k} on={f.origin === k} onPress={() => set({ origin: k })} />)}</View>
              <Text style={st.label}>Genres réalisés</Text>
              <View style={st.row}>{GENRES.map((g) => <Pick key={g} label={g} on={f.genres.includes(g)} onPress={() => set({ genres: f.genres.includes(g) ? f.genres.filter((x) => x !== g) : [...f.genres, g] })} />)}</View>
              <Field label="Expérience" value={f.experience} onChange={(v) => set({ experience: v })} placeholder="Productions passées, diffusions, prix…" multiline />
            </>
          )}
          {step === 2 && (
            <>
              <UploadTile Icon={Upload} label="Extrait vidéo" hint="MP4 ou MOV · 3 minutes maximum" done={f.clip} onPress={() => set({ clip: !f.clip })} />
              <UploadTile Icon={Film} label="Bande-annonce" hint="Facultatif · 2 minutes maximum" done={f.trailer} onPress={() => set({ trailer: !f.trailer })} />
              <Field label="Liens vers vos productions" value={f.links} onChange={(v) => set({ links: v })} placeholder="YouTube, Vimeo, site web…" multiline autoCapitalize="none" />
              <Field label="Projet en cours" value={f.project} onChange={(v) => set({ project: v })} placeholder="Titre, genre, avancement…" multiline />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Link2 size={14} strokeWidth={1.6} color="rgba(245,241,233,0.5)" />
                <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.5)' }}>Ajoutez au moins un extrait, une bande-annonce ou un lien.</Text>
              </View>
            </>
          )}
          {step === 3 && (
            <>
              <Check on={f.rights} onPress={() => set({ rights: !f.rights })} label="Je certifie détenir la propriété ou les droits nécessaires sur les contenus que je publierai (images, musique, voix, modèles IA)." />
              <Check on={f.terms} onPress={() => set({ terms: !f.terms })} label="J’accepte les conditions du programme partenaire Ciné Saga." />
              <Check on={f.rules} onPress={() => set({ rules: !f.rules })} label="J’accepte les règles de publication et de monétisation." />
            </>
          )}
        </Animated.View>

        <View style={{ marginTop: 18, gap: 12 }}>
          {step < STEPS.length - 1
            ? <GoldCTA label="Continuer" Icon={ArrowRight} disabled={!valid} onPress={() => setStep(step + 1)} />
            : <GoldCTA label="Soumettre ma candidature" disabled={!valid} onPress={async () => { if (!s.loggedIn) { s.showToast('Connectez-vous pour envoyer votre candidature'); router.push('/auth'); return; } if (await s.submitApplication(f)) setDone(true); else s.showToast('Envoi impossible, réessayez'); }} />}
          {step > 0 && <GlassCTA label="Étape précédente" onPress={() => setStep(step - 1)} />}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  label: { fontFamily: fonts.medium, fontSize: 13, color: 'rgba(245,241,233,0.7)', marginBottom: 10, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
});
