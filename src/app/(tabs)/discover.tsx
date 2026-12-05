import React, { useMemo, useState } from 'react';
import { View, ScrollView, TextInput, Pressable, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { productions, producers, categories, producerById } from '../../data';
import { colors, fonts, space, radius } from '../../theme';
import { T, Glass, Chip, SectionHeader, EmptyState, tap, IconName } from '../../components/ui';
import { PosterCard } from '../../components/Poster';

const COUNTRIES = ['Tous pays', "Côte d'Ivoire", 'Sénégal', 'Mali', 'Bénin', 'Cameroun', 'Togo', 'Guinée'];
const TYPES = ['Tous types', 'Série', 'Film', 'Mini-série'];
const ORIGINS = ['Toutes origines', 'Traditionnelle', 'Assistée par IA', 'Générée par IA'];
const ACCESS = ['Gratuit & Premium', 'Gratuit', 'Premium'];

function Cycle({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  const active = value !== options[0];
  return <Chip label={value} active={active} icon="options-outline" onPress={() => onChange(options[(options.indexOf(value) + 1) % options.length])} />;
}

export default function Discover() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const [genre, setGenre] = useState<string | null>(null);
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [type, setType] = useState(TYPES[0]);
  const [origin, setOrigin] = useState(ORIGINS[0]);
  const [access, setAccess] = useState(ACCESS[0]);

  const filtering = q.length > 0 || genre || country !== COUNTRIES[0] || type !== TYPES[0] || origin !== ORIGINS[0] || access !== ACCESS[0];
  const results = useMemo(() => productions.filter((p) => {
    const s = q.trim().toLowerCase();
    const prod = producerById(p.producerId);
    if (s && !(p.title.toLowerCase().includes(s) || prod.name.toLowerCase().includes(s) || p.genres.join(' ').toLowerCase().includes(s))) return false;
    if (genre && !p.genres.includes(genre)) return false;
    if (country !== COUNTRIES[0] && p.country !== country) return false;
    if (type !== TYPES[0] && p.type !== type) return false;
    if (origin !== ORIGINS[0] && p.origin !== origin) return false;
    if (access === 'Gratuit' && !p.free) return false;
    if (access === 'Premium' && p.free) return false;
    return true;
  }), [q, genre, country, type, origin, access]);

  const col = (width - space.xl * 2 - 14 * 2) / 3;

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 140 }}>
        <View style={{ paddingHorizontal: space.xl }}>
          <T v="title">Découvrir</T>
          <T v="body">Trouvez votre prochaine histoire</T>
          <Glass radius={radius.pill} style={{ marginTop: space.lg, height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 10 }}>
            <Ionicons name="search" size={18} color={colors.ivoryDim} />
            <TextInput value={q} onChangeText={setQ} placeholder="Titre, acteur, producteur, genre…" placeholderTextColor={colors.ivoryFaint}
              style={{ flex: 1, color: colors.ivory, fontFamily: fonts.regular, fontSize: 15 }} returnKeyType="search" />
            {q ? <Pressable onPress={() => setQ('')}><Ionicons name="close-circle" size={18} color={colors.ivoryDim} /></Pressable>
              : <Ionicons name="mic-outline" size={18} color={colors.ivoryDim} />}
          </Glass>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 10, paddingTop: space.lg }}>
          <Cycle options={ACCESS} value={access} onChange={setAccess} />
          <Cycle options={TYPES} value={type} onChange={setType} />
          <Cycle options={COUNTRIES} value={country} onChange={setCountry} />
          <Cycle options={ORIGINS} value={origin} onChange={setOrigin} />
        </ScrollView>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.xl, gap: 14, marginTop: space.xl }}>
          {categories.map((c, i) => {
            const on = genre === c.name;
            return (
              <Animated.View key={c.name} entering={FadeInDown.delay(i * 40)}>
                <Pressable onPress={() => { tap(); setGenre(on ? null : c.name); }} style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                  <Glass radius={radius.lg} style={{ width: col, height: col * 0.9, alignItems: 'center', justifyContent: 'center', gap: 8, borderColor: on ? colors.gold : colors.glassBorder }}>
                    <Ionicons name={c.icon as IconName} size={30} color={colors.gold} />
                    <T v="small">{c.name}</T>
                  </Glass>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        {filtering ? (
          <>
            <SectionHeader title={`${results.length} résultat${results.length > 1 ? 's' : ''}`} />
            {results.length === 0 ? (
              <EmptyState icon="search" title="Aucun résultat" body="Essayez un autre titre ou retirez quelques filtres."
                action={{ label: 'Réinitialiser', onPress: () => { setQ(''); setGenre(null); setCountry(COUNTRIES[0]); setType(TYPES[0]); setOrigin(ORIGINS[0]); setAccess(ACCESS[0]); } }} />
            ) : (
              <Animated.View layout={LinearTransition} style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.xl, gap: 14 }}>
                {results.map((p) => <PosterCard key={p.id} p={p} width={col} height={col * 1.5} />)}
              </Animated.View>
            )}
          </>
        ) : (
          <>
            <SectionHeader title="Tendances" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 14 }}>
              {productions.slice(0, 6).map((p) => <PosterCard key={p.id} p={p} width={150} height={220} />)}
            </ScrollView>
            <SectionHeader title="Collections" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 14 }}>
              {[
                { t: 'Amours impossibles', g: 'Romance' },
                { t: 'Secrets de famille', g: 'Drame' },
                { t: 'Nuits de suspense', g: 'Suspense' },
                { t: 'Créations IA', g: null, o: 'Générée par IA' },
              ].map((c) => (
                <Pressable key={c.t} onPress={() => { tap(); if (c.g) setGenre(c.g); if (c.o) setOrigin(c.o); }}>
                  <Glass style={{ width: 220, height: 110, padding: space.lg, justifyContent: 'flex-end', borderColor: colors.goldBorder }}>
                    <Ionicons name="albums-outline" size={20} color={colors.gold} style={{ position: 'absolute', top: 16, left: 16 }} />
                    <T v="display" style={{ fontSize: 22, lineHeight: 26 }}>{c.t}</T>
                  </Glass>
                </Pressable>
              ))}
            </ScrollView>
            <SectionHeader title="Nouveaux producteurs" />
            <View style={{ paddingHorizontal: space.xl, gap: 12 }}>
              {producers.map((pr) => (
                <Pressable key={pr.id} onPress={() => { tap(); router.push(`/producer/${pr.id}`); }}>
                  <Glass style={{ flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 }}>
                    <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: pr.palette[0], alignItems: 'center', justifyContent: 'center' }}>
                      <T v="label" style={{ color: colors.gold, fontFamily: fonts.display, fontSize: 20 }}>{pr.name[0]}</T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <T v="label">{pr.name}</T>
                        {pr.verified && <Ionicons name="checkmark-circle" size={15} color={colors.gold} />}
                      </View>
                      <T v="caption">{pr.country}{pr.followers > 0 ? ` · ${pr.followers.toLocaleString('fr-FR')} abonnés` : ''}</T>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.ivoryFaint} />
                  </Glass>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
