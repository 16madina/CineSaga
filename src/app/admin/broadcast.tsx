import React, { useState } from 'react';
import { View, TextInput, Alert, Platform } from 'react-native';
import { colors, space, radius, fonts } from '../../theme';
import { T, GoldButton, Screen, ScreenHeader } from '../../components/ui';
import { supabase } from '../../lib/supabase';
import { useStore } from '../../store';

const input = { color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(255,255,255,0.04)', marginBottom: space.lg } as const;

function confirm(msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(msg));
  return new Promise((res) => Alert.alert('Envoyer à tout le monde ?', msg, [{ text: 'Annuler', style: 'cancel', onPress: () => res(false) }, { text: 'Envoyer', onPress: () => res(true) }]));
}

/** Administration › Annonce : notification envoyée à tous les comptes (préférence « Annonces ») */
export default function Broadcast() {
  const s = useStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (busy) return;
    if (!title.trim() || !body.trim()) return s.showToast('Titre et message requis');
    if (!(await confirm(`« ${title.trim()} »\n${body.trim()}`))) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('admin_broadcast', { p_title: title, p_body: body, p_url: url.trim() || null });
    setBusy(false);
    if (error) return s.showToast('Envoi impossible');
    s.showToast(`Annonce envoyée à ${data} compte(s)`);
    setTitle(''); setBody(''); setUrl('');
  };

  if (!s.isAdmin) return <Screen header={<ScreenHeader title="Annonce" />}><T v="body" style={{ textAlign: 'center', marginTop: 40 }}>Réservé à l’administration.</T></Screen>;

  return (
    <Screen header={<ScreenHeader title="Envoyer une annonce" subtitle="Notification à tous les spectateurs" />}>
      <View style={{ paddingHorizontal: space.xl, paddingBottom: 40 }}>
        <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>Titre</T>
        <TextInput value={title} onChangeText={setTitle} maxLength={60} placeholder="Ex. : Nouvelle saison !" placeholderTextColor={colors.ivoryFaint} style={input} />
        <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>Message</T>
        <TextInput value={body} onChangeText={setBody} maxLength={180} multiline placeholder="Ex. : La Deuxième Épouse revient avec 3 nouveaux épisodes." placeholderTextColor={colors.ivoryFaint} style={[input, { minHeight: 100, textAlignVertical: 'top' }]} />
        <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>Écran à ouvrir (facultatif)</T>
        <TextInput value={url} onChangeText={setUrl} autoCapitalize="none" placeholder="/series/deuxieme-epouse" placeholderTextColor={colors.ivoryFaint} style={input} />
        <GoldButton label={busy ? 'Envoi…' : 'Envoyer l’annonce'} icon="megaphone" onPress={send} />
        <T v="caption" style={{ marginTop: space.md }}>Les personnes qui ont désactivé « Annonces Ciné Saga » la voient dans l’app mais ne reçoivent pas d’alerte sur leur téléphone.</T>
      </View>
    </Screen>
  );
}
