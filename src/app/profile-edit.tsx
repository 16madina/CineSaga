import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { colors, space, radius, fonts } from '../theme';
import { T, Glass, GoldButton, Screen, ScreenHeader, Chip, tap } from '../components/ui';
import { supabase } from '../lib/supabase';
import { useStore } from '../store';
import { useCatalog } from '../catalog';
import { pickImage, uploadToBucket } from '../lib/videoUpload';

const COUNTRIES = ["Côte d'Ivoire", 'Sénégal', 'Mali', 'Cameroun', 'Burkina Faso', 'Guinée', 'Bénin', 'Togo', 'RD Congo', 'Gabon', 'Canada', 'France', 'Autre'];

type Channel = { id: string; slug: string; name: string; bio: string; country: string; avatar_url: string | null; banner_url: string | null };

function Field({ label, value, onChange, placeholder, multiline, max }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; max: number }) {
  return (
    <View style={{ marginBottom: space.lg }}>
      <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>{label}</T>
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.ivoryFaint} multiline={multiline} maxLength={max}
        style={{ color: colors.ivory, fontFamily: fonts.regular, fontSize: 15, minHeight: multiline ? 110 : 48, paddingHorizontal: 14, paddingVertical: 12, textAlignVertical: 'top', borderRadius: radius.md, borderWidth: 1, borderColor: colors.goldBorder, backgroundColor: 'rgba(255,255,255,0.04)' }} />
      {multiline && <T v="caption" style={{ alignSelf: 'flex-end', marginTop: 4 }}>{value.length}/{max}</T>}
    </View>
  );
}

function Photo({ uri, size, round, onPress, loading, label }: { uri: string | null; size: number; round?: boolean; onPress: () => void; loading: boolean; label: string }) {
return (
  <Pressable onPress={() => { tap(); onPress(); }} style={{ alignItems: 'center', gap: 8 }}>
    <View style={{ width: round ? size : '100%', height: size, borderRadius: round ? size / 2 : radius.lg, overflow: 'hidden', borderWidth: 2, borderColor: colors.gold, backgroundColor: '#2A1A0E', alignItems: 'center', justifyContent: 'center' }}>
      {uri ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : <Ionicons name={round ? 'person' : 'image-outline'} size={size * 0.35} color={colors.goldBorder} />}
      {loading && <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.gold} /></View>}
    </View>
    <T v="caption" style={{ color: colors.gold }}>{label}</T>
  </Pressable>
);
}

/** Modifier mon profil : photo et nom ; pour un créateur, sa chaîne publique (photo, bannière, nom, bio, pays) */
export default function ProfileEdit() {
  const s = useStore();
  const catalog = useCatalog();
  const [name, setName] = useState(s.displayName === 'Invité' ? '' : s.displayName);
  const [avatar, setAvatar] = useState<string | null>(s.avatarUrl);
  const [ch, setCh] = useState<Channel | null | undefined>(undefined); // undefined = chargement, null = pas de chaîne
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!s.loggedIn) { router.replace('/auth'); return; }
    const t = setTimeout(async () => {
      const { data } = await supabase.from('producers').select('id, slug, name, bio, country, avatar_url, banner_url').eq('owner_id', s.userId ?? '').order('created_at').limit(1).maybeSingle();
      setCh(data ? { ...data, bio: data.bio ?? '', country: data.country ?? '' } : null);
    }, 0);
    return () => clearTimeout(t);
  }, [s.loggedIn, s.userId]);

  const photo = async (target: 'avatar' | 'channel-avatar' | 'channel-banner') => {
    const img = await pickImage(target === 'channel-banner' ? [16, 9] : [1, 1]);
    if (!img) return;
    setBusy(target);
    try {
      if (target === 'avatar') setAvatar(await uploadToBucket('avatars', s.userId!, 'avatar', img));
      else if (ch) {
        const url = await uploadToBucket('posters', ch.id, target === 'channel-avatar' ? 'chaine-photo' : 'chaine-banniere', img);
        setCh({ ...ch, [target === 'channel-avatar' ? 'avatar_url' : 'banner_url']: url });
      }
    } catch { s.showToast('Envoi de l’image impossible'); }
    setBusy(null);
  };

  const save = async () => {
    if (busy) return;
    if (!name.trim()) return s.showToast('Indiquez votre nom');
    if (ch && !ch.name.trim()) return s.showToast('Indiquez le nom de votre chaîne');
    setBusy('save');
    const r1 = await supabase.from('profiles').update({ display_name: name.trim(), avatar_url: avatar }).eq('id', s.userId!);
    const r2 = ch ? await supabase.from('producers').update({ name: ch.name.trim(), bio: ch.bio.trim(), country: ch.country, avatar_url: ch.avatar_url, banner_url: ch.banner_url }).eq('id', ch.id) : { error: null };
    setBusy(null);
    if (r1.error || r2.error) return s.showToast('Enregistrement impossible');
    await s.refreshProfile();
    catalog.reload(); // la page publique et les cartes créateur se mettent à jour
    s.showToast('Profil mis à jour');
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={<ScreenHeader title="Modifier mon profil" />}>
        <View style={{ paddingHorizontal: space.xl, paddingBottom: 40 }}>
          {/* Mon profil */}
          <T v="caption" style={{ color: colors.gold, letterSpacing: 1, marginBottom: space.md }}>MON PROFIL</T>
          <View style={{ alignItems: 'center', marginBottom: space.lg }}>
            <Photo uri={avatar} size={110} round onPress={() => photo('avatar')} loading={busy === 'avatar'} label={avatar ? 'Changer la photo' : 'Ajouter une photo'} />
          </View>
          <Field label="Nom affiché" value={name} onChange={setName} placeholder="Votre nom" max={60} />
          <Glass style={{ padding: space.md, marginBottom: space.xl }}>
            <T v="caption">E-mail : {s.email}</T>
            <Pressable onPress={() => router.push('/account')}><T v="caption" style={{ color: colors.gold, marginTop: 4 }}>Mot de passe et e-mail › Mon compte</T></Pressable>
          </Glass>

          {/* Ma chaîne publique (créateurs) */}
          {ch === undefined && <ActivityIndicator color={colors.gold} />}
          {ch && (
            <>
              <T v="caption" style={{ color: colors.gold, letterSpacing: 1, marginBottom: space.md }}>MA CHAÎNE PUBLIQUE</T>
              <Photo uri={ch.banner_url} size={150} onPress={() => photo('channel-banner')} loading={busy === 'channel-banner'} label={ch.banner_url ? 'Changer la bannière (16:9)' : 'Ajouter une bannière (16:9)'} />
              <View style={{ alignItems: 'center', marginTop: space.lg, marginBottom: space.lg }}>
                <Photo uri={ch.avatar_url} size={92} round onPress={() => photo('channel-avatar')} loading={busy === 'channel-avatar'} label={ch.avatar_url ? 'Changer le logo' : 'Ajouter un logo'} />
              </View>
              <Field label="Nom de la chaîne" value={ch.name} onChange={(v) => setCh({ ...ch, name: v })} placeholder="Ex. : Babi Films" max={60} />
              <Field label="Présentation (bio)" value={ch.bio} onChange={(v) => setCh({ ...ch, bio: v })} placeholder="Votre univers, vos histoires…" multiline max={400} />
              <T v="small" style={{ marginBottom: 8, color: colors.ivoryDim }}>Pays</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: space.lg }}>
                {COUNTRIES.map((c) => <Chip key={c} label={c} active={ch.country === c} onPress={() => setCh({ ...ch, country: c })} />)}
              </View>
              <Pressable onPress={() => router.push(`/producer/${ch.slug}`)} style={{ marginBottom: space.lg }}>
                <T v="small" style={{ color: colors.gold, textAlign: 'center' }}>Voir ma page publique ›</T>
              </Pressable>
            </>
          )}

          <GoldButton label={busy === 'save' ? 'Enregistrement…' : 'Enregistrer'} icon="checkmark" onPress={save} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
