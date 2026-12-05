import React, { useEffect, useState } from 'react';
import { View, ScrollView, Text, TextInput, Pressable, StyleSheet, useWindowDimensions, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import {
  KeyRound, Sparkles, Clapperboard, Coins, UsersRound, ChartLine, Handshake, Hourglass, CircleCheck, CircleX, ShieldAlert, FlaskConical, ArrowRight, LucideIcon,
} from 'lucide-react-native';
import { useStore, PartnerStatus } from '../../store';
import { colors, fonts } from '../../theme';
import { LiquidGlass, Halo } from '../../components/LiquidGlass';
import { GoldCTA, GlassCTA, StudioHeader, Pick } from '../../components/StudioUI';

const PERKS: { Icon: LucideIcon; t: string; d: string }[] = [
  { Icon: Clapperboard, t: 'Publiez vos films et séries', d: 'Traditionnels, assistés ou générés par IA.' },
  { Icon: Coins, t: 'Monétisez vos productions', d: 'Épisodes payants, séries complètes, catalogue Premium.' },
  { Icon: UsersRound, t: 'Développez votre communauté', d: 'Abonnés, notifications de sortie, chaîne publique.' },
  { Icon: ChartLine, t: 'Suivez vos performances', d: 'Vues, temps de visionnage, revenus.' },
  { Icon: Handshake, t: 'Ciné Saga Acquisitions', d: 'Proposez vos productions à l’achat ou en licence.' },
];

const STATUS: Record<Exclude<PartnerStatus, 'aucun' | 'actif'>, { Icon: LucideIcon; title: string; body: string; tone: string }> = {
  en_attente: { Icon: Hourglass, title: 'Demande en cours d’examen', body: 'Notre équipe étudie votre candidature. Vous recevrez une notification et un e-mail dès qu’une décision sera prise.', tone: colors.gold },
  approuve: { Icon: CircleCheck, title: 'Demande approuvée', body: 'Félicitations ! Saisissez le code partenaire reçu par e-mail pour activer votre Studio.', tone: '#9FD9AE' },
  refuse: { Icon: CircleX, title: 'Demande non retenue', body: 'Votre candidature n’a pas été retenue pour le moment. Vous pourrez soumettre une nouvelle demande avec un portfolio enrichi.', tone: '#E0675F' },
  suspendu: { Icon: ShieldAlert, title: 'Compte partenaire suspendu', body: 'L’accès au Studio est temporairement suspendu. Contactez l’assistance pour en savoir plus.', tone: '#E0675F' },
};

const CODE_ERRORS = {
  invalide: 'Ce code n’est pas valide. Vérifiez qu’il correspond à celui reçu par e-mail.',
  expire: 'Ce code a expiré. Contactez l’assistance pour en recevoir un nouveau.',
  deja_utilise: 'Ce code a déjà été utilisé. Il est personnel et ne peut servir qu’une fois.',
};

export default function StudioAccess() {
  const { width: W } = useWindowDimensions();
  const s = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  // partenaire actif : accès direct au tableau de bord
  useEffect(() => { if (s.partnerStatus === 'actif') router.replace('/studio'); }, [s.partnerStatus]);

  const [busy, setBusy] = useState(false);
  const activate = async () => {
    if (!s.loggedIn) { router.push('/auth'); return; }
    setBusy(true); const r = await s.activateCode(code); setBusy(false);
    if (r === 'ok') { s.showToast('Bienvenue dans Ciné Saga Studio'); return; }
    setError(CODE_ERRORS[r]);
  };

  const st = s.partnerStatus !== 'aucun' && s.partnerStatus !== 'actif' ? STATUS[s.partnerStatus] : null;
  const canUseCode = s.partnerStatus === 'aucun' || s.partnerStatus === 'approuve';
  const canApply = s.partnerStatus === 'aucun' || s.partnerStatus === 'refuse';

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.black }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#8A5A14" size={W * 1.8} x={W * 0.8} y={W * 0.3} opacity={0.45} />
        <Halo color="#6A1A14" size={W * 1.6} x={0} y={W * 1.3} opacity={0.3} />
      </View>
      <StudioHeader title="" />

      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 60 }}>
        <Animated.View entering={FadeInDown.duration(500)} style={{ alignItems: 'center', marginTop: 4 }}>
          <LiquidGlass radius={30} level="regular" style={{ width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
            <View><Clapperboard size={28} strokeWidth={1.4} color={colors.gold} /></View>
          </LiquidGlass>
          <Text style={{ fontFamily: fonts.display, fontSize: 36, color: colors.ivory, marginTop: 16, textAlign: 'center' }}>
            Ciné Saga <Text style={{ color: colors.gold }}>Studio</Text>
          </Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: 'rgba(245,241,233,0.75)', marginTop: 8, textAlign: 'center' }}>Votre talent. Votre cinéma. Vos revenus.</Text>
        </Animated.View>

        {/* Statut de la demande */}
        {st && (
          <Animated.View entering={FadeIn} style={{ marginTop: 26 }}>
            <LiquidGlass radius={22} style={{ padding: 18, flexDirection: 'row', gap: 14, borderColor: st.tone }}>
              <View><st.Icon size={26} strokeWidth={1.6} color={st.tone} /></View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory }}>{st.title}</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, color: 'rgba(245,241,233,0.75)', marginTop: 4 }}>{st.body}</Text>
                {s.partnerStatus === 'en_attente' && s.application?.studioName && (
                  <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: colors.gold, marginTop: 8 }}>Candidature : {s.application.studioName}</Text>
                )}
              </View>
            </LiquidGlass>
          </Animated.View>
        )}

        {(canUseCode || canApply) && (
          <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory, textAlign: 'center', marginTop: 30 }}>Êtes-vous déjà créateur partenaire ?</Text>
        )}

        {/* J'ai un code partenaire */}
        {canUseCode && (
          <LiquidGlass radius={24} style={{ padding: 18, marginTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View><KeyRound size={20} strokeWidth={1.6} color={colors.gold} /></View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory }}>J’ai un code partenaire</Text>
            </View>
            <LiquidGlass radius={16} level="subtle" style={{ marginTop: 14, paddingHorizontal: 16, borderColor: error ? '#E0675F' : undefined }}>
              <TextInput value={code} onChangeText={(t) => { setCode(t); setError(null); }} placeholder="CINE-XXXX-XXXXXX" placeholderTextColor="rgba(245,241,233,0.35)"
                autoCapitalize="characters" autoCorrect={false}
                style={{ height: 50, color: colors.ivory, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: 1.5 }} />
            </LiquidGlass>
            {error && <Text style={{ fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: '#E0675F', marginTop: 8 }}>{error}</Text>}
            <GoldCTA label={busy ? 'Vérification…' : 'Activer mon Studio'} Icon={ArrowRight} onPress={activate} disabled={busy || code.trim().length < 6} style={{ marginTop: 14 }} />
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: 'rgba(245,241,233,0.45)', marginTop: 10, textAlign: 'center' }}>Le code est personnel, utilisable une seule fois et non transférable.</Text>
          </LiquidGlass>
        )}

        {/* Je souhaite devenir partenaire */}
        {canApply && (
          <LiquidGlass radius={24} style={{ padding: 18, marginTop: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View><Sparkles size={20} strokeWidth={1.6} color={colors.gold} /></View>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory }}>Je souhaite devenir partenaire</Text>
            </View>
            <View style={{ gap: 14, marginTop: 16 }}>
              {PERKS.map(({ Icon, t, d }) => (
                <View key={t} style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: 'rgba(217,183,124,0.1)', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={17} strokeWidth={1.6} color={colors.gold} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>{t}</Text>
                    <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.6)', marginTop: 1 }}>{d}</Text>
                  </View>
                </View>
              ))}
            </View>
            <GlassCTA label="Faire une demande" Icon={ArrowRight} onPress={() => router.push('/studio/apply')} style={{ marginTop: 18 }} />
          </LiquidGlass>
        )}

        {/* Simulation de statut : réservée aux administrateurs (affichage local uniquement) */}
        {s.isAdmin && <View style={{ marginTop: 34, padding: 16, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(217,183,124,0.3)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FlaskConical size={16} strokeWidth={1.6} color={colors.gold} />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.gold }}>Aperçu admin · simuler un statut</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {([['aucun', 'Spectateur'], ['en_attente', 'En attente'], ['approuve', 'Approuvé'], ['actif', 'Partenaire actif'], ['refuse', 'Refusé'], ['suspendu', 'Suspendu']] as [PartnerStatus, string][]).map(([k, l]) => (
              <Pick key={k} label={l} on={s.partnerStatus === k} onPress={() => { s.setPartnerStatus(k); setError(null); }} />
            ))}
          </View>
          <Text style={{ fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: 'rgba(245,241,233,0.5)', marginTop: 12 }}>
            Aperçu admin : change seulement l’affichage sur cet appareil. Les vrais codes sont générés en approuvant une demande dans l’Administration.
          </Text>
        </View>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
