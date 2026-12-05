import React, { useState } from 'react';
import { View, Pressable, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { transactions, productionsOf } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, space, radius, config } from '../../theme';
import { T, Glass, GoldButton, Screen, ScreenHeader, Chip } from '../../components/ui';

const money = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $`;

export default function Wallet() {
  const s = useStore();
  const [balance, setBalance] = useState(4260.75);
  const [method, setMethod] = useState('Virement bancaire');
  const shares = [0.48, 0.32, 0.2];
  return (
    <Screen tint="#3A2A12" header={<ScreenHeader title="Mes revenus" subtitle="Portefeuille producteur" />}>
      <View style={{ paddingHorizontal: space.xl }}>
        <Animated.View entering={FadeInDown}>
          <View style={{ borderRadius: radius.xl, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(241,215,164,0.5)' }}>
            <LinearGradient colors={['#E9CC92', '#C9A465', '#8E6A33']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: space.xl, height: 200, justifyContent: 'space-between' }}>
              <View style={{ position: 'absolute', right: -40, top: -40, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,255,255,0.18)' }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="label" style={{ color: colors.black }}>Solde disponible</T>
                <T v="label" style={{ color: colors.black, fontFamily: fonts.display }}>Ciné Saga</T>
              </View>
              <T v="display" style={{ color: colors.black, fontSize: 40 }}>{money(balance)} <T v="label" style={{ color: colors.black }}>{config.currency}</T></T>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <T v="caption" style={{ color: 'rgba(9,9,11,0.7)' }}>En attente : {money(812.4)}</T>
                <T v="caption" style={{ color: 'rgba(9,9,11,0.7)' }}>Babi Films</T>
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: space.lg }}>
          <Glass style={{ flex: 1, padding: space.lg }}>
            <T v="caption">Revenus du mois</T>
            <T v="h2" style={{ marginTop: 4 }}>{money(1280.5)}</T>
            <T v="caption" style={{ color: colors.success }}>↑ +32 %</T>
          </Glass>
          <Glass style={{ flex: 1, padding: space.lg }}>
            <T v="caption">Revenus cumulés</T>
            <T v="h2" style={{ marginTop: 4 }}>{money(18940)}</T>
            <T v="caption">Commission {config.platformCommission * 100} %</T>
          </Glass>
        </View>

        <T v="h2" style={{ marginTop: space.xxl, marginBottom: space.md }}>Revenus par production</T>
        {productionsOf('babi-films').slice(0, 3).map((p, i) => (
          <View key={p.id} style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <T v="small">{p.title}</T><T v="small" style={{ color: colors.gold }}>{money(1280.5 * shares[i])}</T>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.08)' }}>
              <View style={{ width: `${shares[i] * 100}%`, height: 6, borderRadius: 3, backgroundColor: colors.gold }} />
            </View>
          </View>
        ))}

        <T v="h2" style={{ marginTop: space.xl, marginBottom: space.md }}>Méthode de versement</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {['Virement bancaire', 'Mobile Money', 'PayPal'].map((m) => <Chip key={m} label={m} active={method === m} onPress={() => setMethod(m)} />)}
        </View>

        <GoldButton style={{ marginTop: space.xl }} icon="arrow-up-circle" label="Retirer mes gains"
          onPress={() => balance <= 0 ? s.showToast('Aucun solde disponible') : Alert.alert('Demande de retrait', `Retirer ${money(balance)} via ${method} ?`, [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Confirmer', onPress: () => { setBalance(0); s.showToast('Retrait demandé — sous 3 jours ouvrés'); } },
          ])} />

        <T v="h2" style={{ marginTop: space.xxl, marginBottom: space.md }}>Historique</T>
        {transactions.map((t) => (
          <Glass key={t.id} style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: 12, marginBottom: 10 }}>
            <Ionicons name={t.amount > 0 ? 'arrow-down-circle' : 'arrow-up-circle'} size={22} color={t.amount > 0 ? colors.success : colors.ivoryDim} />
            <View style={{ flex: 1 }}><T v="small">{t.label}</T><T v="caption">{t.date}</T></View>
            <T v="label" style={{ color: t.amount > 0 ? colors.success : colors.ivory }}>{t.amount > 0 ? '+' : ''}{money(t.amount)}</T>
          </Glass>
        ))}
      </View>
    </Screen>
  );
}
