import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useStore } from '../store';
import { colors, fonts, space, radius, goldGradient } from '../theme';
import { T, Glass, GoldButton, GhostButton, Chip, Screen, ScreenHeader } from '../components/ui';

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

export default function Shop() {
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
              ? <GhostButton label="Gérer mon abonnement" style={{ marginTop: space.xl }} onPress={() => s.showToast('Gérez votre abonnement dans les réglages de l’App Store ou de Google Play')} />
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

        <GhostButton label="Restaurer mes achats" icon="refresh" style={{ marginTop: space.lg }} onPress={() => s.showToast('Achats restaurés')} />
        <T v="caption" style={{ textAlign: 'center', marginTop: space.lg }}>Prototype : aucun paiement réel. En production, les achats passeront par l’App Store et Google Play.</T>
      </View>
    </Screen>
  );
}
