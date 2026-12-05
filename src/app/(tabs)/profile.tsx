import React, { useState } from 'react';
import { View, ScrollView, Switch, Alert, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../store';
import { colors, space, fonts } from '../../theme';
import { T, Glass, Row, GhostButton, Backdrop } from '../../components/ui';
import { Avatar } from '../../components/TopBar';

export default function Profile() {
  const insets = useSafeAreaInsets();
  const s = useStore();
  const [dataSaver, setDataSaver] = useState(false);
  const [notifs, setNotifs] = useState(true);
  const [parental, setParental] = useState(false);

  if (!s.loggedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.black, justifyContent: 'center', padding: space.xl }}>
        <Backdrop />
        <T v="display" style={{ textAlign: 'center' }}>Ciné Saga</T>
        <T v="body" style={{ textAlign: 'center', marginVertical: space.lg }}>Connectez-vous pour retrouver votre liste, vos achats et vos producteurs favoris.</T>
        <GhostButton label="Se connecter" icon="log-in-outline" onPress={() => router.push('/auth')} />
      </View>
    );
  }

  const sw = (v: boolean, set: (b: boolean) => void) => (
    <Switch value={v} onValueChange={set} trackColor={{ true: colors.gold, false: 'rgba(255,255,255,0.15)' }} thumbColor={colors.ivory} />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <Backdrop tint="#2E1E10" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: space.xl, paddingBottom: 140 }}>
        <View style={{ alignItems: 'center' }}>
          <Avatar size={110} />
          {s.premium && (
            <View style={{ marginTop: -14, backgroundColor: colors.gold, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3, flexDirection: 'row', gap: 4, alignItems: 'center' }}>
              <Ionicons name="diamond" size={11} color={colors.black} />
              <T v="caption" style={{ color: colors.black, fontFamily: fonts.bold }}>Premium</T>
            </View>
          )}
          <T v="h2" style={{ marginTop: space.md, fontSize: 22 }}>{s.displayName}</T>
          <T v="caption">{s.email || 'Membre Ciné Saga'}</T>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: space.xl }}>
          {[['128', 'Séries vues', '/list'], [String(s.myList.length), 'Ma liste', '/list'], [String(s.following.length), 'Abonnements', '/producer/babi-films']].map(([n, l, href]) => (
            <Pressable key={l} style={{ flex: 1 }} onPress={() => router.push(href as any)}>
              <Glass style={{ padding: space.md, alignItems: 'center' }}>
                <T v="h2">{n}</T>
                <T v="caption" style={{ marginTop: 2 }}>{l}</T>
              </Glass>
            </Pressable>
          ))}
        </View>

        <T v="caption" style={{ marginTop: space.xxl, marginBottom: space.md, letterSpacing: 1.5 }}>COMPTE</T>
        <Row icon="diamond-outline" title="Mon abonnement" subtitle={s.premium ? 'Premium jusqu’au 12 janv. 2027' : 'Gratuit — passez Premium'} onPress={() => router.push('/shop')} />
        <Row icon="logo-bitcoin" title="Mes crédits" subtitle={`${s.credits} crédits disponibles`} onPress={() => router.push('/shop')} />
        <Row icon="receipt-outline" title="Mes achats" subtitle={`${s.purchases.length} achat(s)`} onPress={() => router.navigate('/list')} />
        <Row icon="people-outline" title="Producteurs suivis" subtitle={`${s.following.length} producteur(s)`} onPress={() => router.push(`/producer/${s.following[0] ?? 'babi-films'}`)} />
        <Row icon="person-outline" title="Informations personnelles" subtitle="Nom, e-mail, mot de passe" onPress={() => s.showToast('Profil à jour')} />

        <T v="caption" style={{ marginTop: space.xl, marginBottom: space.md, letterSpacing: 1.5 }}>PRÉFÉRENCES</T>
        <Row icon="language-outline" title="Langue" subtitle="Français" onPress={() => s.showToast('Langue : Français')} />
        <Row icon="cellular-outline" title="Économie de données" subtitle="Qualité réduite sur réseau mobile" onPress={() => setDataSaver(!dataSaver)} right={sw(dataSaver, setDataSaver)} />
        <Row icon="notifications-outline" title="Notifications" subtitle="Nouveaux épisodes, sorties" onPress={() => setNotifs(!notifs)} right={sw(notifs, setNotifs)} />
        <Row icon="shield-checkmark-outline" title="Contrôle parental" subtitle="Limiter aux contenus Tous publics" onPress={() => setParental(!parental)} right={sw(parental, setParental)} />

        <T v="caption" style={{ marginTop: space.xl, marginBottom: space.md, letterSpacing: 1.5 }}>ASSISTANCE</T>
        <Row icon="help-circle-outline" title="Aide & support" subtitle="FAQ, nous contacter" onPress={() => router.push('/help')} />
        <Row icon="document-outline" title="Conditions d’utilisation" onPress={() => router.push('/help')} />
        <Row icon="lock-closed-outline" title="Politique de confidentialité" onPress={() => router.push('/help')} />

        <GhostButton label="Déconnexion" danger style={{ marginTop: space.lg }} onPress={() => { s.signOut(); router.push('/auth'); }} />
        <View style={{ height: space.lg }} />
        <Row icon="trash-outline" danger title="Supprimer mon compte" onPress={() => Alert.alert('Supprimer le compte', 'Cette action est irréversible (simulation).', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: () => { s.setLoggedIn(false); router.push('/auth'); } }])} />
      </ScrollView>
    </View>
  );
}
