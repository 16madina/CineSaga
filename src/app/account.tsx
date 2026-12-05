import React from 'react';
import { View, Text, ScrollView, Pressable, Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Mail, KeyRound, User, LogOut, Trash2, ShieldCheck } from 'lucide-react-native';
import { useStore } from '../store';
import { supabase } from '../lib/supabase';
import { colors, fonts } from '../theme';
import { LinkRow } from '../components/LinkRow';
import { LEGAL } from '../legal/info';

export default function Account() {
  const insets = useSafeAreaInsets();
  const s = useStore();
  const logout = async () => { await s.signOut(); s.showToast('Vous êtes déconnecté'); router.replace('/'); };
  const askLogout = () => Platform.OS === 'web' ? (window.confirm('Se déconnecter ?') && logout())
    : Alert.alert('Se déconnecter ?', undefined, [{ text: 'Annuler', style: 'cancel' }, { text: 'Se déconnecter', style: 'destructive', onPress: logout }]);
  const resetPwd = async () => {
    if (!s.email) return;
    const { error } = await supabase.auth.resetPasswordForEmail(s.email);
    s.showToast(error ? 'Envoi impossible, réessayez plus tard' : `Lien envoyé à ${s.email}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 18, paddingBottom: 60 }}>
        <Pressable hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} style={{ height: 44, justifyContent: 'center' }}>
          <ChevronLeft size={26} strokeWidth={1.6} color={colors.ivory} />
        </Pressable>
        <Text style={{ fontFamily: fonts.bold, fontSize: 30, color: colors.ivory }}>Mon compte</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: 'rgba(245,241,233,0.6)', marginTop: 4 }}>Infos personnelles, sécurité et confidentialité</Text>

        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.5, color: colors.gold, marginTop: 26 }}>INFORMATIONS</Text>
        <LinkRow Icon={User} t="Nom" d={s.displayName || '—'} onPress={() => s.showToast('Modification du nom : bientôt disponible')} />
        <LinkRow Icon={Mail} t="Adresse e-mail" d={s.email || '—'} onPress={() => {}} />
        <LinkRow Icon={KeyRound} t="Changer le mot de passe" d="Recevoir un lien par e-mail" onPress={resetPwd} />

        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.5, color: colors.gold, marginTop: 26 }}>CONFIDENTIALITÉ</Text>
        <LinkRow Icon={ShieldCheck} t="Politique de confidentialité" d="Vos données et vos droits" onPress={() => router.push('/privacy')} />

        <Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1.5, color: colors.gold, marginTop: 26 }}>SESSION</Text>
        <LinkRow Icon={LogOut} t="Se déconnecter" onPress={askLogout} />
        <LinkRow Icon={Trash2} danger t="Supprimer mon compte" d="Suppression définitive de vos données" onPress={() => router.push('/delete-account')} />

        <Text style={{ fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: 'rgba(245,241,233,0.45)', marginTop: 22 }}>
          Ciné Saga est réservé aux personnes de {LEGAL.minAge} ans et plus.
        </Text>
      </ScrollView>
    </View>
  );
}
