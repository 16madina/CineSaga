import React, { useState } from 'react';
import { View, TextInput, Pressable, useWindowDimensions, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { productions, categories } from '../data';
import { useStore } from '../store';
import { colors, fonts, space, radius } from '../theme';
import { T, Glass, GoldButton, GhostButton, Chip, tap } from '../components/ui';
import { PosterArt } from '../components/Poster';
import { Brand } from '../components/TopBar';
import { supabase } from '../lib/supabase';
import { LEGAL } from '../legal/info';

type Mode = 'login' | 'signup' | 'forgot' | 'verify' | 'genres';

function Input({ icon, placeholder, secure, value, onChange }: { icon: any; placeholder: string; secure?: boolean; value: string; onChange: (v: string) => void }) {
  return (
    <Glass radius={radius.md} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, height: 52, gap: 10, marginBottom: 12 }}>
      <Ionicons name={icon} size={18} color={colors.ivoryDim} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.ivoryFaint} secureTextEntry={secure} autoCapitalize="none"
        style={{ flex: 1, color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, position: 'relative', zIndex: 1, height: '100%' }} />
    </Glass>
  );
}

export default function Auth() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [pwd, setPwd] = useState('');
  const [name, setName] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [genres, setGenres] = useState<string[]>([]);
  const colW = width / 3;

  const [busy, setBusy] = useState(false);
  const finish = async () => {
    // enregistre les genres préférés choisis à l'inscription
    const { data } = await supabase.auth.getUser();
    if (data.user && genres.length) await supabase.from('profiles').update({ favorite_genres: genres }).eq('id', data.user.id);
    s.showToast('Bienvenue sur Ciné Saga'); router.replace('/');
  };
  const fr = (m: string) => /Invalid login/i.test(m) ? 'E-mail ou mot de passe incorrect.'
    : /already registered/i.test(m) ? 'Un compte existe déjà avec cet e-mail.'
    : /Email not confirmed/i.test(m) ? 'Confirmez d’abord votre adresse e-mail.'
    : /Password should/i.test(m) ? 'Le mot de passe doit contenir au moins 6 caractères.'
    : /valid email|invalid format/i.test(m) ? 'Adresse e-mail invalide.' : m;
  const submit = async () => {
    if (busy) return; setBusy(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd });
        if (error) return s.showToast(fr(error.message));
        await finish();
      } else if (mode === 'signup') {
        // restriction d'âge : 18 ans minimum (LEGAL.minAge)
        const y = parseInt(birthYear, 10);
        const age = new Date().getFullYear() - y;
        if (!y || birthYear.length !== 4 || age > 110) return s.showToast('Indiquez votre année de naissance (ex. 1995).');
        if (age < LEGAL.minAge) return s.showToast(`Ciné Saga est réservé aux personnes de ${LEGAL.minAge} ans et plus.`);
        if (!accepted) return s.showToast('Acceptez les conditions d’utilisation pour continuer.');
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: pwd, options: { data: { full_name: name.trim(), birth_year: y, terms_accepted_at: new Date().toISOString() } } });
        if (error) return s.showToast(fr(error.message));
        setMode(data.session ? 'genres' : 'verify');
      } else if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (error) return s.showToast(fr(error.message));
        s.showToast('Lien de réinitialisation envoyé'); setMode('login');
      } else if (mode === 'verify') {
        // l'utilisateur a cliqué sur le lien reçu par e-mail : on tente la connexion
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pwd });
        if (error) return s.showToast(fr(error.message));
        setMode('genres');
      }
    } finally { setBusy(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      {/* Mur d'affiches en arrière-plan */}
      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row', flexWrap: 'wrap', transform: [{ rotate: '-8deg' }, { scale: 1.3 }] }]}>
        {[...productions, ...productions].map((p, i) => <PosterArt key={i} p={p} width={colW} height={colW * 1.5} titleSize={12} style={{ borderWidth: 1, borderColor: colors.black }} />)}
      </View>
      <LinearGradient colors={['rgba(9,9,11,0.3)', 'rgba(9,9,11,0.85)', colors.black]} locations={[0, 0.45, 0.75]} style={StyleSheet.absoluteFill} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: space.xl, paddingBottom: insets.bottom + 24, paddingTop: insets.top + 20 }} keyboardShouldPersistTaps="handled">
          <View style={{ position: 'absolute', top: insets.top + 12, left: space.xl, right: space.xl, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Brand />
            <Pressable onPress={() => router.replace('/')}><T v="small" style={{ color: colors.ivoryDim }}>Explorer sans compte</T></Pressable>
          </View>

          <Animated.View key={mode} entering={FadeInDown.duration(400)}>
            {mode === 'genres' ? (
              <>
                <T v="display" style={{ fontSize: 34, lineHeight: 40 }}>Qu’aimez-vous regarder ?</T>
                <T v="body" style={{ marginVertical: space.md }}>Choisissez au moins 3 genres pour personnaliser votre accueil.</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: space.xl }}>
                  {categories.map((c) => <Chip key={c.name} label={c.name} icon={c.icon as any} active={genres.includes(c.name)} onPress={() => setGenres(genres.includes(c.name) ? genres.filter((g) => g !== c.name) : [...genres, c.name])} />)}
                </View>
                <GoldButton label={genres.length >= 3 ? 'Commencer' : `Encore ${3 - genres.length}`} onPress={() => genres.length >= 3 ? finish() : s.showToast('Choisissez au moins 3 genres')} />
              </>
            ) : (
              <Glass radius={radius.xl} intensity={50} style={{ padding: space.xl }}>
                <T v="display" style={{ fontSize: 32, lineHeight: 38 }}>
                  {mode === 'login' ? 'Bon retour' : mode === 'signup' ? 'Créer un compte' : mode === 'forgot' ? 'Mot de passe oublié' : 'Vérifiez votre e-mail'}
                </T>
                <T v="small" style={{ color: colors.ivoryDim, marginTop: 6, marginBottom: space.xl }}>
                  {mode === 'verify' ? `Ouvrez le lien envoyé à ${email || 'votre adresse'}, puis revenez ici.` : mode === 'forgot' ? 'Nous vous enverrons un lien de réinitialisation.' : 'Des milliers d’histoires vous attendent.'}
                </T>

                {mode === 'signup' && <Input icon="person-outline" placeholder="Nom complet" value={name} onChange={setName} />}
                {mode !== 'verify' && <Input icon="mail-outline" placeholder="Adresse e-mail" value={email} onChange={setEmail} />}
                {(mode === 'login' || mode === 'signup') && <Input icon="lock-closed-outline" placeholder="Mot de passe" secure value={pwd} onChange={setPwd} />}
                {mode === 'signup' && (
                  <>
                    <Input icon="calendar-outline" placeholder="Année de naissance (ex. 1995)" value={birthYear} onChange={(v) => setBirthYear(v.replace(/[^0-9]/g, '').slice(0, 4))} />
                    <Pressable onPress={() => { tap(); setAccepted(!accepted); }} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: space.md }}>
                      <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={22} color={accepted ? colors.gold : colors.ivoryDim} />
                      <T v="small" style={{ flex: 1, color: colors.ivoryDim, lineHeight: 19 }}>
                        J’ai {LEGAL.minAge} ans ou plus et j’accepte les <T v="small" style={{ color: colors.gold }} onPress={() => router.push('/terms')}>conditions d’utilisation</T>, les <T v="small" style={{ color: colors.gold }} onPress={() => router.push('/guidelines')}>règles de la communauté</T> et la <T v="small" style={{ color: colors.gold }} onPress={() => router.push('/privacy')}>politique de confidentialité</T>.
                      </T>
                    </Pressable>
                  </>
                )}
                {mode === 'login' && (
                  <Pressable onPress={() => setMode('forgot')} style={{ alignSelf: 'flex-end', marginBottom: space.lg }}><T v="caption" style={{ color: colors.gold }}>Mot de passe oublié ?</T></Pressable>
                )}

                <GoldButton style={{ marginTop: space.sm }}
                  label={busy ? 'Patientez…' : mode === 'login' ? 'Se connecter' : mode === 'signup' ? 'Créer mon compte' : mode === 'forgot' ? 'Envoyer le lien' : 'J’ai confirmé mon e-mail'}
                  onPress={() => {
                    submit();
                  }} />

                {(mode === 'login' || mode === 'signup') && (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: space.lg }}>
                      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.glassBorder }} />
                      <T v="caption">ou</T>
                      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.glassBorder }} />
                    </View>
                    <GhostButton label="Continuer avec Apple" icon="logo-apple" onPress={() => s.showToast('Connexion Apple : à activer dans Supabase')} />
                    <GhostButton label="Continuer avec Google" icon="logo-google" style={{ marginTop: 10 }} onPress={() => s.showToast('Connexion Google : à activer dans Supabase')} />
                  </>
                )}

                <Pressable onPress={() => { tap(); setMode(mode === 'login' ? 'signup' : 'login'); }} style={{ marginTop: space.lg, alignItems: 'center' }}>
                  <T v="small" style={{ color: colors.ivoryDim }}>
                    {mode === 'login' ? 'Pas encore de compte ? ' : 'Déjà inscrit·e ? '}
                    <T v="small" style={{ color: colors.gold, fontFamily: fonts.semibold }}>{mode === 'login' ? 'S’inscrire' : 'Se connecter'}</T>
                  </T>
                </Pressable>
              </Glass>
            )}
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
