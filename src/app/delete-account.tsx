import React, { useState } from 'react';
import { View, Text, Pressable, Alert, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { LegalPage } from '../components/LegalPage';
import { LEGAL } from '../legal/info';
import { useStore } from '../store';
import { fonts } from '../theme';

const RED = '#E5484D';

export default function DeleteAccount() {
  const s = useStore();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    const ok = await s.deleteAccount();
    setBusy(false);
    if (ok) { s.showToast('Votre compte a été supprimé'); router.replace('/'); }
    else s.showToast('La suppression a échoué. Réessayez ou écrivez-nous.');
  };
  const confirm = () => {
    const msg = 'Votre compte, votre liste, votre historique, vos crédits et vos abonnements suivis seront définitivement supprimés. Cette action est irréversible.';
    if (Platform.OS === 'web') { if (window.confirm(msg)) run(); return; }
    Alert.alert('Supprimer mon compte ?', msg, [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer définitivement', style: 'destructive', onPress: run }]);
  };

  return (
    <LegalPage title="Supprimer mon compte"
      intro={`Vous pouvez supprimer votre compte ${LEGAL.company} et les données associées à tout moment, gratuitement.`}
      sections={[
        { h: 'Depuis l’application', list: ['Ouvrez l’onglet Profil.', 'Touchez « Mon compte ».', 'Touchez « Supprimer mon compte » puis confirmez.'] },
        { h: 'Depuis ce site', p: ['Connectez-vous sur cinesagatv.com avec votre compte, puis revenez sur cette page et utilisez le bouton ci-dessus.'] },
        { h: 'Par e-mail', p: [`Si vous n’avez plus accès à l’application, écrivez à ${LEGAL.privacyEmail} depuis l’adresse liée à votre compte, avec l’objet « Suppression de compte ». Nous traitons la demande sous 7 jours.`] },
        { h: 'Données supprimées', list: [
          'Profil (nom, e-mail, mot de passe, tranche d’âge).',
          'Liste, favoris, progression de lecture, créateurs suivis, genres préférés.',
          'Crédits restants (non remboursables) et épisodes débloqués.',
          'Pour les créateurs : chaîne publique et productions publiées.',
        ] },
        { h: 'Données conservées', p: ['Les justificatifs d’achat sont conservés jusqu’à 10 ans pour nos obligations comptables, puis effacés. Les autres données sont effacées sous 30 jours. Les abonnements Apple ou Google doivent être résiliés séparément dans les réglages du store.'] },
      ]}>
      <View style={{ marginTop: 22 }}>
        {s.loggedIn ? (
          <Pressable onPress={confirm} disabled={busy} style={({ pressed }) => ({ opacity: pressed || busy ? 0.7 : 1 })}>
            <View style={{ height: 54, borderRadius: 27, borderWidth: 1.3, borderColor: RED, backgroundColor: 'rgba(229,72,77,0.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {busy ? <ActivityIndicator color={RED} /> : <Trash2 size={20} strokeWidth={1.8} color={RED} />}
              <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: RED }}>Supprimer définitivement mon compte</Text>
            </View>
            {!!s.email && <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.5)', textAlign: 'center', marginTop: 8 }}>Compte : {s.email}</Text>}
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/auth')}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#D9B77C' }}>Se connecter pour supprimer mon compte ›</Text>
          </Pressable>
        )}
      </View>
    </LegalPage>
  );
}
