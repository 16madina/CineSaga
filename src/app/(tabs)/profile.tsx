import { Image } from 'expo-image';
import React from 'react';
import { Emblem } from '../../components/Emblem';
import { View, ScrollView, Pressable, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Play, Bell, Settings, BadgeCheck, Crown, Pencil, Clapperboard, CirclePlay, Clock, CircleCheck, Download, User, CreditCard,
  MonitorSmartphone, Globe, Users, ShieldCheck, CircleHelp, Info, ChevronRight, LogOut, Film, LucideIcon,
} from 'lucide-react-native';
import { useStore } from '../../store';
import { canShowPrices } from '../../lib/billing';
import { colors, fonts, goldGradient } from '../../theme';
import { tap, T, GhostButton, Backdrop } from '../../components/ui';
import { LiquidGlass, Halo } from '../../components/LiquidGlass';

const G = 16;
const dim = 'rgba(245,241,233,0.65)';

/** Bordure champagne fine + verre sombre (même langage que les cartes Créateurs) */
function GoldGlass({ radius, children, style, strong }: { radius: number; children: React.ReactNode; style?: any; strong?: boolean }) {
  return (
    <LiquidGlass radius={radius} level="regular" edge={false} style={style}>
      <LinearGradient colors={strong ? ['rgba(232,201,142,0.85)', 'rgba(217,183,124,0.35)', 'rgba(217,183,124,0.6)'] : ['rgba(232,201,142,0.45)', 'rgba(217,183,124,0.12)', 'rgba(217,183,124,0.28)']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius }} />
      <View style={{ position: 'absolute', top: 1, left: 1, right: 1, bottom: 1, borderRadius: radius - 1, backgroundColor: strong ? '#1A140C' : '#110E0D' }} />
      <LinearGradient colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']} style={{ position: 'absolute', top: 1, left: 1, right: 1, height: '55%', borderRadius: radius - 1 }} />
      {children}
    </LiquidGlass>
  );
}

function Stat({ Icon, n, l, onPress }: { Icon: LucideIcon; n: number; l: string; onPress: () => void }) {
  return (
    <Pressable style={{ flex: 1 }} onPress={() => { tap(); onPress(); }}>
      <GoldGlass radius={18} style={{ height: 112, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
        <Icon size={26} strokeWidth={1.6} color={colors.gold} />
        <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ivory, marginTop: 4 }}>{n}</Text>
        <Text numberOfLines={2} adjustsFontSizeToFit style={{ fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 15, color: 'rgba(245,241,233,0.85)', textAlign: 'center' }}>{l}</Text>
      </GoldGlass>
    </Pressable>
  );
}

function MenuRow({ Icon, t, d, onPress }: { Icon: LucideIcon; t: string; d: string; onPress: () => void }) {
  return (
    <Pressable onPress={() => { tap(); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      <GoldGlass radius={20} style={{ height: 62, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 18 }}>
        <Icon size={27} strokeWidth={1.5} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory }}>{t}</Text>
          <Text numberOfLines={1} style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginTop: 2 }}>{d}</Text>
        </View>
        <ChevronRight size={22} strokeWidth={1.6} color="rgba(245,241,233,0.8)" />
      </GoldGlass>
    </Pressable>
  );
}

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const s = useStore();

  if (!s.loggedIn) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.black, justifyContent: 'center', padding: 28 }}>
        <Backdrop />
        <T v="display" style={{ textAlign: 'center' }}>Ciné Saga</T>
        <T v="body" style={{ textAlign: 'center', marginVertical: 20 }}>Connectez-vous pour retrouver votre liste, vos achats et vos créateurs favoris.</T>
        <GhostButton label="Se connecter" icon="log-in-outline" onPress={() => router.push('/auth')} />
      </View>
    );
  }

  const inProgress = Object.keys(s.progress || {}).length;
  const done = Object.values(s.progress || {}).filter((p: any) => (p?.percent ?? 0) >= 95).length;
  const studio = () => router.push(s.partnerStatus === 'actif' ? '/studio' : '/studio/access');
  const name = s.displayName || 'Madina';

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} pointerEvents="none">
        <Halo color="#B07A22" size={W * 1.5} x={W * 0.85} y={W * 0.45} opacity={0.5} />
        <Halo color="#5A3410" size={W * 1.8} x={W * 0.2} y={W * 2.2} opacity={0.25} />
        {/* bobine décorative */}
        <View style={{ position: 'absolute', top: insets.top + 70, right: -30, opacity: 0.32, transform: [{ rotate: '-18deg' }] }}>
          <Film size={170} strokeWidth={0.9} color={colors.gold} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 150 }}>
        {/* En-tête */}
        <View style={{ paddingHorizontal: G + 6, height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Emblem size={30} />
            <Text style={{ fontFamily: fonts.displayRegular, fontSize: 25, color: colors.ivory, letterSpacing: -0.3 }}>Ciné <Text style={{ color: colors.gold }}>Saga</Text></Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push('/notifications'); }}>
              <Bell size={23} strokeWidth={1.5} color={colors.ivory} />
              <View style={{ position: 'absolute', top: 0, right: 1, width: 7, height: 7, borderRadius: 4, backgroundColor: colors.gold }} />
            </Pressable>
            <Pressable hitSlop={10} onPress={() => { tap(); router.push(s.loggedIn ? '/profile-edit' : '/auth'); }}>
              <Settings size={23} strokeWidth={1.5} color={colors.ivory} />
            </Pressable>
          </View>
        </View>

        <View style={{ paddingHorizontal: G + 6, marginTop: 8 }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 32, color: colors.ivory, letterSpacing: -0.4 }}>Mon profil</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 15, color: dim, marginTop: 2 }}>Gérez votre compte et vos préférences</Text>
        </View>

        {/* Identité */}
        <View style={{ paddingHorizontal: G, marginTop: 18, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ shadowColor: colors.gold, shadowOpacity: 0.55, shadowRadius: 16 }}>
            <LinearGradient colors={goldGradient} style={{ width: 96, height: 96, borderRadius: 48, padding: 3 }}>
              {s.avatarUrl
                ? <Image source={{ uri: s.avatarUrl }} style={{ flex: 1, borderRadius: 48 }} contentFit="cover" transition={250} />
                : (
                  <LinearGradient colors={['#5A3418', '#1A0E08']} style={{ flex: 1, borderRadius: 48, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 42, color: colors.gold }}>{name[0]}</Text>
                  </LinearGradient>
                )}
            </LinearGradient>
            <Pressable hitSlop={8} onPress={() => { tap(); router.push(s.loggedIn ? '/profile-edit' : '/auth'); }}
              style={{ position: 'absolute', right: -2, bottom: 2, width: 30, height: 30, borderRadius: 15, overflow: 'hidden' }}>
              <LinearGradient colors={goldGradient} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Pencil size={14} strokeWidth={2} color={colors.black} />
              </LinearGradient>
            </Pressable>
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ivory, flexShrink: 1 }}>{name}</Text>
              {s.partnerStatus === 'actif' && <BadgeCheck size={20} strokeWidth={2} color={colors.black} fill={colors.gold} />}
            </View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: dim, marginTop: 2 }}>Membre depuis {s.memberSince}</Text>
            {s.premium && (
              <View style={{ alignSelf: 'flex-start', marginTop: 8, height: 26, borderRadius: 13, paddingHorizontal: 11, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: colors.gold, backgroundColor: 'rgba(217,183,124,0.1)' }}>
                <Crown size={13} strokeWidth={1.8} color={colors.gold} fill={colors.gold} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 12.5, color: colors.gold }}>Premium</Text>
              </View>
            )}
          </View>
          {/* Accès unique au Studio */}
          <Pressable onPress={() => { tap(); studio(); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }], shadowColor: colors.gold, shadowOpacity: 0.5, shadowRadius: 12 })}>
            <GoldGlass radius={22} strong style={{ height: 44, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Clapperboard size={19} strokeWidth={1.6} color={colors.gold} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15.5, color: colors.ivory }}>Studio</Text>
              {s.partnerStatus === 'en_attente' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: colors.gold }} />}
            </GoldGlass>
          </Pressable>
        </View>

        {/* Statistiques */}
        <View style={{ paddingHorizontal: G, marginTop: 20, flexDirection: 'row', gap: 8 }}>
          <Stat Icon={CirclePlay} n={s.myList.length} l={'Titres dans\nma liste'} onPress={() => router.navigate('/list')} />
          <Stat Icon={Clock} n={inProgress} l="En cours" onPress={() => router.navigate('/list')} />
          <Stat Icon={CircleCheck} n={done} l="Terminés" onPress={() => router.navigate('/list')} />
          <Stat Icon={Download} n={s.downloads.length} l="Téléchargements" onPress={() => router.navigate('/list')} />
        </View>

        {/* Premium */}
        <Pressable onPress={() => { tap(); router.push('/shop'); }} style={{ paddingHorizontal: G, marginTop: 16 }}>
          <GoldGlass radius={22} strong style={{ paddingHorizontal: 18, paddingVertical: 16 }}>
            <LinearGradient colors={['rgba(217,183,124,0.22)', 'rgba(217,183,124,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: 22 }]} />
            <View style={{ position: 'absolute', right: 34, top: -6, opacity: 0.9 }}>
              <Crown size={54} strokeWidth={1.2} color={colors.gold} fill="rgba(217,183,124,0.35)" />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Crown size={24} strokeWidth={1.6} color={colors.gold} fill={colors.gold} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 19, color: colors.ivory }}>CinéSaga Premium</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 8, gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, color: 'rgba(245,241,233,0.8)' }}>Accès illimité · Sans publicité · Exclusivités</Text>
              <LinearGradient colors={goldGradient} style={{ height: 34, borderRadius: 17, paddingHorizontal: 14, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 12.5, color: colors.black }}>{s.premium ? 'Gérer mon abonnement' : canShowPrices ? 'Passer Premium' : 'Mon compte'}</Text>
              </LinearGradient>
            </View>
          </GoldGlass>
        </Pressable>

        {/* Menu */}
        <View style={{ paddingHorizontal: G, marginTop: 16, gap: 9 }}>
          {s.isAdmin && (
            <Pressable onPress={() => { tap(); router.push('/admin'); }} style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1, shadowColor: colors.gold, shadowOpacity: 0.4, shadowRadius: 12 })}>
              <LinearGradient colors={goldGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: 62, borderRadius: 20, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 16 }}>
                <ShieldCheck size={26} strokeWidth={1.7} color={colors.black} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.bold, fontSize: 16, color: colors.black }}>Administration</Text>
                  <Text style={{ fontFamily: fonts.medium, fontSize: 12.5, color: 'rgba(9,9,11,0.7)' }}>Utilisateurs, créateurs, signalements, revenus</Text>
                </View>
                <ChevronRight size={22} strokeWidth={2} color={colors.black} />
              </LinearGradient>
            </Pressable>
          )}
          <MenuRow Icon={User} t="Mon compte" d="Infos personnelles, e-mail, mot de passe" onPress={() => router.push('/account')} />
          <MenuRow Icon={CreditCard} t="Paiements et abonnements" d={canShowPrices ? "Premium, crédits, historique d'achats" : "Crédits et Premium de votre compte"} onPress={() => router.push('/shop')} />
          <MenuRow Icon={Download} t="Mes téléchargements" d="Regarder hors connexion" onPress={() => router.navigate('/list')} />
          <MenuRow Icon={MonitorSmartphone} t="Mes appareils" d="Appareils connectés" onPress={() => s.showToast('1 appareil connecté')} />
          <MenuRow Icon={Bell} t="Notifications" d="Alertes, nouveautés, suivis" onPress={() => router.push('/notifications')} />
          <MenuRow Icon={Globe} t="Langue et région" d="Français (CA) • Afrique de l'Ouest" onPress={() => s.showToast('Langue : Français')} />
          <MenuRow Icon={CircleHelp} t="Aide et support" d="FAQ, nous contacter" onPress={() => router.push('/support')} />
          <MenuRow Icon={Info} t="À propos de CinéSaga" d="Version, conditions, confidentialité" onPress={() => router.push('/about')} />
          <MenuRow Icon={Users} t="Règles de la communauté" d="Contenus autorisés, signalement" onPress={() => router.push('/guidelines')} />
        </View>

        <Pressable onPress={() => { tap(); s.signOut().then(() => { s.showToast('Vous êtes déconnecté'); router.replace('/'); }); }} style={{ paddingHorizontal: G, marginTop: 22 }}>
          <GoldGlass radius={28} style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <LogOut size={22} strokeWidth={1.7} color="#E5484D" />
            <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: '#E5484D' }}>Se déconnecter</Text>
          </GoldGlass>
        </Pressable>
        <Pressable onPress={() => router.push('/delete-account')} style={{ alignSelf: 'center', marginTop: 16, padding: 6 }}>
          <Text style={{ fontFamily: fonts.medium, fontSize: 13.5, color: 'rgba(229,72,77,0.85)' }}>Supprimer mon compte</Text>
        </Pressable>
      </ScrollView>

      <LinearGradient pointerEvents="none" colors={['rgba(9,9,11,0.95)', 'rgba(9,9,11,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 12 }} />
    </View>
  );
}
