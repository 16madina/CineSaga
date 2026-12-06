import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../store';
import { colors, fonts, space, radius, goldGradient } from '../theme';
import { T, Glass, GoldButton, GhostButton, Chip, Screen, ScreenHeader } from '../components/ui';
import { canShowPrices, openAccount, ACCOUNT_LINK_ENABLED } from '../lib/billing';

// Produits prévus pour RevenueCat / App Store / Google Play (identifiants à reprendre côté stores)
const PACKS = [
  { id: 'credits_100', credits: 100, price: '1,99 $' },
  { id: 'credits_300', credits: 300, price: '4,99 $', bonus: '+20 %' },
  { id: 'credits_800', credits: 800, price: '11,99 $', bonus: '+35 %' },
];
const PLANS = [
  { id: 'premium_monthly', label: 'Mensuel', price: '7,99 $ / mois' },
  { id: 'premium_yearly', label: 'Annuel', price: '69,99 $ / an', bonus: '−27 %' },
];

/** Dans l'app iPhone/Android : écran neutre, sans prix ni bouton d'achat (règles Apple / Google) */
function MembersInfo() {
  const s = useStore();
  return (
    <Screen tint="#3A2A12" header={<ScreenHeader title="Mon compte Ciné Saga" subtitle={`${s.credits} crédits · ${s.premium ? 'Premium actif' : 'Compte gratuit'}`} />}>
      <View style={{ paddingHorizontal: space.xl, alignItems: 'center' }}>
        <Ionicons name="lock-closed" size={44} color={colors.gold} style={{ marginTop: space.xl }} />
        <T v="h2" style={{ textAlign: 'center', marginTop: space.lg }}>Certains épisodes sont réservés aux membres</T>
        <T v="body" style={{ textAlign: 'center', marginTop: space.md, color: colors.ivoryDim }}>
          Votre compte Ciné Saga est le même partout. Ce qui est actif sur votre compte (crédits, Premium) apparaît automatiquement ici.
        </T>
        <Glass style={{ alignSelf: 'stretch', marginTop: space.xl, padding: space.lg, gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="label">Crédits</T><T v="label" style={{ color: colors.gold }}>{s.credits}</T></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="label">Premium</T><T v="label" style={{ color: s.premium ? colors.success : colors.ivoryDim }}>{s.premium ? 'Actif' : 'Inactif'}</T></View>
        </Glass>
        {ACCOUNT_LINK_ENABLED && <GoldButton label="Gérer mon compte" icon="open-outline" style={{ marginTop: space.xl, alignSelf: 'stretch' }} onPress={openAccount} />}
        <GhostButton label="Actualiser" icon="refresh" style={{ marginTop: space.md, alignSelf: 'stretch' }} onPress={async () => { await s.refreshProfile(); s.showToast('Compte actualisé'); }} />
      </View>
    </Screen>
  );
}

export default function Shop() {
  if (!canShowPrices) return <MembersInfo />;
  return <WebShop />;
}

/** Site web : prix et paiement (Mobile Money / carte) */
function WebShop() {
  const s = useStore();
  const [tab, setTab] = useState<'Premium' | 'Crédits'>('Premium');
  const [plan, setPlan] = useState(PLANS[1].id);
  return (
    <Screen tint="#3A2A12" header={<ScreenHeader title="Boutique" subtitle={`${s.credits} crédits · ${s.premium ? 'Premium actif' : 'Compte gratuit'}`} />}>
      <View style={{ paddingHorizontal: space.xl }}>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: space.xl }}>
          {(['Premium', 'Crédits'] as const).map((t) => <Chip key={t} label={t} active={tab === t} onPress={() => setTab(t)} />)}
        </View>

        {tab === 'Premium' ? (
          <>
            <T v="display" style={{ fontSize: 34, lineHeight: 40 }}>Ciné Saga Premium</T>
            {['Tous les Originals sans déblocage', 'Streaming HD et téléchargements', 'Sans publicité', 'Accès anticipé aux nouveautés'].map((b) => (
              <View key={b} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 12 }}>
                <Ionicons name="checkmark-circle" size={18} color={colors.gold} /><T v="small">{b}</T>
              </View>
            ))}
            <View style={{ gap: 12, marginTop: space.xl }}>
              {PLANS.map((p) => (
                <Pressable key={p.id} onPress={() => setPlan(p.id)}>
                  <Glass style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', borderColor: plan === p.id ? colors.gold : colors.glassBorder, borderWidth: plan === p.id ? 1 : 0.5 }}>
                    <Ionicons name={plan === p.id ? 'radio-button-on' : 'radio-button-off'} size={20} color={colors.gold} />
                    <View style={{ flex: 1, marginLeft: 12 }}><T v="label">{p.label}</T><T v="caption">{p.price}</T></View>
                    {p.bonus && <View style={{ backgroundColor: colors.gold, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }}><T v="caption" style={{ color: colors.black, fontFamily: fonts.bold }}>{p.bonus}</T></View>}
                  </Glass>
                </Pressable>
              ))}
            </View>
            {s.premium
              ? <GhostButton label="Gérer mon abonnement" style={{ marginTop: space.xl }} onPress={() => s.showToast('Gestion de l’abonnement disponible prochainement')} />
              : <GoldButton label="S’abonner" icon="diamond" style={{ marginTop: space.xl }} onPress={() => s.showToast('Abonnement Premium disponible prochainement')} />}
          </>
        ) : (
          <View style={{ gap: 12 }}>
            {PACKS.map((p) => (
              <Pressable key={p.id} onPress={() => s.addCredits(p.credits)}>
                <Glass style={{ padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                  <LinearGradient colors={goldGradient} style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name="logo-bitcoin" size={24} color={colors.black} />
                  </LinearGradient>
                  <View style={{ flex: 1 }}>
                    <T v="h2">{p.credits} crédits</T>
                    {p.bonus && <T v="caption" style={{ color: colors.success }}>{p.bonus} offerts</T>}
                  </View>
                  <Glass radius={radius.pill} style={{ paddingHorizontal: 14, paddingVertical: 8, borderColor: colors.goldBorder }}><T v="label">{p.price}</T></Glass>
                </Glass>
              </Pressable>
            ))}
          </View>
        )}

        <T v="caption" style={{ textAlign: 'center', marginTop: space.lg }}>Paiement par Orange Money, Wave, MTN ou carte bancaire : bientôt disponible. Vos achats s’activent sur votre compte, dans l’app comme sur le site.</T>
      </View>
    </Screen>
  );
}
