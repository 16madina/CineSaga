import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert, Platform, ActivityIndicator, RefreshControl, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import {
  ChevronLeft, ShieldCheck, Users, Clapperboard, Flag, Coins, Inbox, LayoutDashboard, UserPlus, Crown, Film, Eye, Search, BadgeCheck,
  Ban, CircleCheck, CircleX, Mail, ChevronDown, ChevronUp, LucideIcon, ListChecks,
  Bell,
} from 'lucide-react-native';
import { Image } from 'expo-image';
import { useStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { colors, fonts, goldGradient } from '../../theme';
import { Halo } from '../../components/LiquidGlass';
import { PushPanel } from '../../components/admin/PushPanel';

type Tab = 'apercu' | 'push' | 'validation' | 'users' | 'creators' | 'apps' | 'reports' | 'revenue';
const TABS: { k: Tab; l: string; I: LucideIcon }[] = [
  { k: 'apercu', l: 'Aperçu', I: LayoutDashboard },
  { k: 'validation', l: 'Validation', I: ListChecks },
  { k: 'push', l: 'Notifications push', I: Bell },
  { k: 'users', l: 'Utilisateurs', I: Users },
  { k: 'creators', l: 'Créateurs', I: Clapperboard },
  { k: 'apps', l: 'Demandes', I: Inbox },
  { k: 'reports', l: 'Signalements', I: Flag },
  { k: 'revenue', l: 'Revenus', I: Coins },
];
const dim = 'rgba(245,241,233,0.6)';
const n = (v: any) => Number(v ?? 0).toLocaleString('fr-FR');
const money = (v: any) => `${Number(v ?? 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} $`;
const date = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

function confirmAsk(title: string, msg: string, ok: () => void) {
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${msg}`)) ok(); return; }
  Alert.alert(title, msg, [{ text: 'Annuler', style: 'cancel' }, { text: 'Confirmer', style: 'destructive', onPress: ok }]);
}

function showCode(email: string, code: string) {
  const msg = `Code partenaire de ${email} :\n\n${code}\n\nEnvoyez-le-lui par e-mail. Il est personnel, utilisable une fois, valable 30 jours.`;
  if (Platform.OS === 'web') window.prompt(msg, code); else Alert.alert('Demande approuvée', msg, [{ text: 'OK' }]);
}

function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return (
    <View style={[{ borderRadius: 18, borderWidth: 1, borderColor: 'rgba(217,183,124,0.28)', backgroundColor: 'rgba(22,18,15,0.85)', padding: 14 }, style]}>{children}</View>
  );
}

function Kpi({ I, v, l, w, accent }: { I: LucideIcon; v: string; l: string; w: number; accent?: boolean }) {
  return (
    <Card style={{ width: w, borderColor: accent ? 'rgba(229,72,77,0.6)' : 'rgba(217,183,124,0.28)' }}>
      <I size={20} strokeWidth={1.6} color={accent ? '#E5484D' : colors.gold} />
      <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ivory, marginTop: 8 }}>{v}</Text>
      <Text numberOfLines={2} style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 2 }}>{l}</Text>
    </Card>
  );
}

function Pill({ label, color = colors.gold }: { label: string; color?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 9, height: 22, borderRadius: 11, borderWidth: 1, borderColor: color, justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 11, color }}>{label}</Text>
    </View>
  );
}

function Btn({ label, I, onPress, danger, gold }: { label: string; I?: LucideIcon; onPress: () => void; danger?: boolean; gold?: boolean }) {
  const c = danger ? '#E5484D' : gold ? colors.black : colors.gold;
  const inner = (
    <View style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: gold ? 0 : 1, borderColor: danger ? 'rgba(229,72,77,0.6)' : 'rgba(217,183,124,0.5)' }}>
      {I && <I size={15} strokeWidth={1.9} color={c} />}
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12.5, color: c }}>{label}</Text>
    </View>
  );
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {gold ? <LinearGradient colors={goldGradient} style={{ borderRadius: 17 }}>{inner}</LinearGradient> : inner}
    </Pressable>
  );
}

export default function Admin() {
  const insets = useSafeAreaInsets();
  const { width: W } = useWindowDimensions();
  const s = useStore();
  const [tab, setTab] = useState<Tab>('apercu');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ov, setOv] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [creators, setCreators] = useState<any[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [prods, setProds] = useState<Record<string, any[]>>({});
  const [apps, setApps] = useState<any[]>([]);
  const [appFilter, setAppFilter] = useState('en_attente');
  const [pend, setPend] = useState<any[]>([]);
  const [pendFilter, setPendFilter] = useState('soumise');
  const [reports, setReports] = useState<any[]>([]);
  const [repFilter, setRepFilter] = useState('nouveau');
  const [rev, setRev] = useState<any[]>([]);

  const call = async (fn: string, args?: any) => {
    const { data, error } = await supabase.rpc(fn, args);
    if (error) { setErr(error.message); return null; }
    return data;
  };

  const load = useCallback(async () => {
    if (!s.isAdmin) return;
    setLoading(true); setErr(null);
    if (tab === 'apercu') setOv(await call('admin_overview'));
    if (tab === 'users') setUsers((await call('admin_users', { q: q.trim() })) ?? []);
    if (tab === 'creators') setCreators((await call('admin_creators')) ?? []);
    if (tab === 'validation') setPend((await call('admin_pending_productions', { p_status: pendFilter })) ?? []);
    if (tab === 'apps') setApps((await call('admin_applications', { p_status: appFilter })) ?? []);
    if (tab === 'reports') setReports((await call('admin_reports', { p_status: repFilter })) ?? []);
    if (tab === 'revenue') { setRev((await call('admin_revenue')) ?? []); setOv(await call('admin_overview')); }
    setLoading(false);
  }, [tab, s.isAdmin, appFilter, repFilter, pendFilter, q]);
  useEffect(() => { load(); }, [tab, s.isAdmin, appFilter, repFilter, pendFilter]);

  if (!s.isAdmin) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.black, alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <ShieldCheck size={40} strokeWidth={1.3} color={colors.gold} />
        <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ivory, marginTop: 14 }}>Accès réservé</Text>
        <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: dim, textAlign: 'center', marginTop: 6 }}>Cette section est réservée aux administrateurs Ciné Saga.</Text>
        <View style={{ marginTop: 20 }}><Btn label="Retour" onPress={() => router.replace('/profile')} /></View>
      </View>
    );
  }

  const kw = (W - 32 - 10) / 2;
  const toggleCreator = async (id: string) => {
    if (open === id) return setOpen(null);
    setOpen(id);
    if (!prods[id]) { const d = await call('admin_creator_productions', { p_producer: id }); setProds((p) => ({ ...p, [id]: d ?? [] })); }
  };
  const maxRev = Math.max(1, ...rev.map((r) => Number(r.gross) + Number(r.credits_sold)));

  return (
    <View style={{ flex: 1, backgroundColor: colors.black }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: W, overflow: 'hidden' }} pointerEvents="none">
        <Halo color="#B07A22" size={W * 1.4} x={W * 0.85} y={W * 0.1} opacity={0.4} />
      </View>
      <View style={{ paddingTop: insets.top + 4, paddingHorizontal: 16 }}>
        <View style={{ height: 46, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable hitSlop={10} onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}><ChevronLeft size={27} strokeWidth={1.6} color={colors.ivory} /></Pressable>
          <ShieldCheck size={22} strokeWidth={1.6} color={colors.gold} />
          <Text style={{ fontFamily: fonts.bold, fontSize: 24, color: colors.ivory }}>Administration</Text>
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}>
        {TABS.map(({ k, l, I }) => {
          const on = tab === k;
          const badge = k === 'reports' ? ov?.reports_open : k === 'apps' ? ov?.applications_pending : 0;
          return (
            <Pressable key={k} onPress={() => { Haptics.selectionAsync().catch(() => {}); setTab(k); }}>
              <View style={{ height: 36, paddingHorizontal: 13, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? colors.gold : 'rgba(25,25,31,0.7)', borderWidth: 1, borderColor: on ? colors.gold : 'rgba(217,183,124,0.3)' }}>
                <I size={15} strokeWidth={1.8} color={on ? colors.black : colors.ivory} />
                <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: on ? colors.black : colors.ivory }}>{l}</Text>
                {!!badge && <View style={{ minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Text style={{ fontFamily: fonts.bold, fontSize: 10.5, color: '#fff' }}>{badge}</Text></View>}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 60 }} keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.gold} />}>
        {err && <Card style={{ borderColor: '#E5484D', marginBottom: 12 }}><Text style={{ fontFamily: fonts.regular, fontSize: 13, color: '#E5484D' }}>{err}</Text></Card>}
        {loading && !ov && <ActivityIndicator color={colors.gold} style={{ marginTop: 30 }} />}

        {tab === 'push' && <PushPanel width={W} />}

        {tab === 'apercu' && ov && (
          <>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1.4, color: colors.gold, marginBottom: 10 }}>COMMUNAUTÉ</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Kpi I={Users} v={n(ov.users)} l="Utilisateurs inscrits" w={kw} />
              <Kpi I={UserPlus} v={`+${n(ov.users_7d)}`} l={`Nouveaux (7 j) · ${n(ov.users_30d)} sur 30 j`} w={kw} />
              <Kpi I={Crown} v={n(ov.premium)} l="Abonnés Premium" w={kw} />
              <Kpi I={BadgeCheck} v={n(ov.affiliates)} l="Créateurs partenaires (affiliés)" w={kw} />
              <Kpi I={Clapperboard} v={n(ov.creators)} l="Chaînes de créateurs" w={kw} />
              <Kpi I={Inbox} v={n(ov.applications_pending)} l="Demandes en attente" w={kw} accent={ov.applications_pending > 0} />
            </View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1.4, color: colors.gold, marginVertical: 10, marginTop: 22 }}>CATALOGUE ET MODÉRATION</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Kpi I={Film} v={n(ov.productions)} l="Productions" w={kw} />
              <Kpi I={Clapperboard} v={n(ov.episodes)} l="Épisodes en ligne" w={kw} />
              <Kpi I={Eye} v={n(ov.views)} l="Vues totales" w={kw} />
              <Kpi I={Flag} v={n(ov.reports_open)} l="Signalements à traiter" w={kw} accent={ov.reports_open > 0} />
            </View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1.4, color: colors.gold, marginVertical: 10, marginTop: 22 }}>REVENUS</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Kpi I={Coins} v={n(ov.credits_sold)} l="Crédits vendus" w={kw} />
              <Kpi I={Coins} v={money(ov.commission)} l="Commission Ciné Saga" w={kw} />
            </View>
          </>
        )}

        {tab === 'users' && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, borderRadius: 23, paddingHorizontal: 16, borderWidth: 1, borderColor: 'rgba(217,183,124,0.3)', backgroundColor: 'rgba(25,25,31,0.7)', marginBottom: 12 }}>
              <Search size={17} strokeWidth={1.7} color={colors.gold} />
              <TextInput value={q} onChangeText={setQ} onSubmitEditing={load} returnKeyType="search" placeholder="E-mail ou nom…" placeholderTextColor="rgba(245,241,233,0.4)" autoCapitalize="none"
                style={{ flex: 1, color: colors.ivory, fontFamily: fonts.regular, fontSize: 15 }} />
            </View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginBottom: 8 }}>{users.length} utilisateur{users.length > 1 ? 's' : ''}</Text>
            {users.map((u) => {
              const banned = u.banned_until && new Date(u.banned_until) > new Date();
              return (
                <Card key={u.id} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Text style={{ fontFamily: fonts.semibold, fontSize: 15.5, color: colors.ivory }}>{u.display_name || 'Sans nom'}</Text>
                    {u.is_admin && <Pill label="Admin" />}
                    {u.is_producer && <Pill label="Créateur" color="#9FD9AE" />}
                    {u.premium_until && new Date(u.premium_until) > new Date() && <Pill label="Premium" />}
                    {banned && <Pill label="Suspendu" color="#E5484D" />}
                  </View>
                  <Text selectable style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.gold, marginTop: 4 }}>{u.email}</Text>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 4 }}>
                    Inscrit le {date(u.created_at)} · dernière connexion {date(u.last_sign_in_at)}{u.birth_year ? ` · né(e) en ${u.birth_year}` : ''} · {n(u.credits)} crédits
                  </Text>
                  {!u.is_admin && (
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      {banned
                        ? <Btn label="Réactiver" I={CircleCheck} onPress={() => confirmAsk('Réactiver ce compte ?', u.email, async () => { await call('admin_ban_user', { p_user: u.id, p_days: 0 }); load(); })} />
                        : <>
                          <Btn label="Suspendre 7 j" I={Ban} onPress={() => confirmAsk('Suspendre 7 jours ?', u.email, async () => { await call('admin_ban_user', { p_user: u.id, p_days: 7 }); load(); })} />
                          <Btn label="Bannir" I={Ban} danger onPress={() => confirmAsk('Bannir définitivement ?', `${u.email} ne pourra plus se connecter.`, async () => { await call('admin_ban_user', { p_user: u.id, p_days: 36500 }); load(); })} />
                        </>}
                    </View>
                  )}
                </Card>
              );
            })}
          </>
        )}

        {tab === 'creators' && (
          <>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginBottom: 8 }}>{creators.length} chaîne{creators.length > 1 ? 's' : ''} de créateurs</Text>
            {creators.map((c) => (
              <Card key={c.id} style={{ marginBottom: 10 }}>
                <Pressable onPress={() => toggleCreator(c.id)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory }}>{c.name} {c.verified ? '✓' : ''}</Text>
                    {open === c.id ? <ChevronUp size={18} color={dim} /> : <ChevronDown size={18} color={dim} />}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                    <Mail size={13} strokeWidth={1.7} color={colors.gold} />
                    <Text selectable style={{ fontFamily: fonts.regular, fontSize: 13, color: c.owner_email ? colors.gold : dim }}>{c.owner_email || 'Aucun compte lié (chaîne de démonstration)'}</Text>
                  </View>
                  <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginTop: 6 }}>
                    {c.country || '—'} · {n(c.followers)} abonnés · {n(c.productions)} production{c.productions > 1 ? 's' : ''} · {n(c.episodes)} épisodes · {n(c.views)} vues · {money(c.net)} gagnés
                  </Text>
                </Pressable>
                {open === c.id && (
                  <View style={{ marginTop: 12, gap: 8 }}>
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      <Btn label={c.verified ? 'Retirer le badge' : 'Vérifier'} I={BadgeCheck} onPress={async () => { await call('admin_set_verified', { p_producer: c.id, p_verified: !c.verified }); load(); }} />
                      <Btn label="Voir la chaîne" onPress={() => router.push(`/producer/${c.slug}`)} />
                    </View>
                    {(prods[c.id] ?? []).map((p) => (
                      <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderColor: 'rgba(217,183,124,0.15)' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>{p.title}</Text>
                          <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim }}>{n(p.episodes)} épisodes · {n(p.views)} vues · {p.age_rating} · {p.published_at ? 'en ligne' : 'masquée'}</Text>
                        </View>
                        <Btn label={p.published_at ? 'Masquer' : 'Publier'} danger={!!p.published_at} onPress={() => confirmAsk(p.published_at ? 'Masquer cette production ?' : 'Remettre en ligne ?', p.title, async () => {
                          await call('admin_set_published', { p_production: p.id, p_published: !p.published_at });
                          const d = await call('admin_creator_productions', { p_producer: c.id }); setProds((x) => ({ ...x, [c.id]: d ?? [] }));
                        })} />
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            ))}
          </>
        )}

        {tab === 'validation' && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {[['soumise', 'À valider'], ['publiee', 'Publiées'], ['refusee', 'Refusées'], ['tous', 'Toutes']].map(([k, l]) => (
                <Btn key={k} label={l} gold={pendFilter === k} onPress={() => setPendFilter(k)} />
              ))}
              <Btn label="Importer des vidéos" I={Film} onPress={() => router.push('/admin/import')} />
            </View>
            {!pend.length && !loading && <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: dim, textAlign: 'center', marginTop: 30 }}>Aucune production à valider.</Text>}
            {pend.map((p) => {
              const ok = Number(p.ready) > 0;
              return (
                <Card key={p.id} style={{ marginBottom: 10 }}>
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ width: 62, height: 93, borderRadius: 8, overflow: 'hidden', backgroundColor: '#2A1A0E' }}>
                      {p.poster_url && <Image source={{ uri: p.poster_url }} style={{ width: 62, height: 93 }} contentFit="cover" />}
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15.5, color: colors.ivory }}>{p.title}</Text>
                        <Pill label={p.status === 'soumise' ? 'à valider' : p.status} />
                      </View>
                      <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: colors.gold, marginTop: 3 }}>{p.channel}</Text>
                      <Text selectable style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 2 }}>{p.owner_email} · reçue le {date(p.created_at)}</Text>
                      <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: ok ? 'rgba(245,241,233,0.85)' : colors.danger, marginTop: 4 }}>
                        {n(p.ready)}/{n(p.episodes)} vidéo(s) prête(s) · bande-annonce {p.trailer_ready ? 'prête' : 'absente'} · droits {p.rights ? 'certifiés' : 'non certifiés'}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                    {p.status !== 'publiee' && (
                      <Btn label="Publier" I={CircleCheck} gold onPress={() => {
                        if (!ok) return setErr('Aucune vidéo prête : impossible de publier.');
                        confirmAsk('Publier cette production ?', `${p.title}\nElle sera visible par tous les spectateurs (${n(p.ready)} épisode(s) prêt(s)).`, async () => { await call('admin_set_production_status', { p_production: p.id, p_status: 'publiee' }); load(); });
                      }} />
                    )}
                    {p.status !== 'refusee' && (
                      <Btn label={p.status === 'publiee' ? 'Retirer' : 'Refuser'} I={CircleX} danger onPress={() => confirmAsk(p.status === 'publiee' ? 'Retirer du catalogue ?' : 'Refuser cette production ?', p.title, async () => { await call('admin_set_production_status', { p_production: p.id, p_status: 'refusee' }); load(); })} />
                    )}
                    {p.status === 'publiee' && <Btn label="Voir la fiche" onPress={() => router.push(`/series/${p.slug}`)} />}
                  </View>
                </Card>
              );
            })}
          </>
        )}

        {tab === 'apps' && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {[['en_attente', 'En attente'], ['approuve', 'Approuvées'], ['refuse', 'Refusées'], ['tous', 'Toutes']].map(([k, l]) => (
                <Btn key={k} label={l} gold={appFilter === k} onPress={() => setAppFilter(k)} />
              ))}
            </View>
            {!apps.length && !loading && <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: dim, textAlign: 'center', marginTop: 30 }}>Aucune demande.</Text>}
            {apps.map((a) => (
              <Card key={a.id} style={{ marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15.5, color: colors.ivory }}>{a.data?.studioName || a.data?.fullName || 'Demande'}</Text>
                  <Pill label={a.status.replace('_', ' ')} />
                </View>
                <Text selectable style={{ fontFamily: fonts.regular, fontSize: 13, color: colors.gold, marginTop: 4 }}>{a.email}</Text>
                <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 4 }}>Reçue le {date(a.created_at)}</Text>
                {Object.entries(a.data ?? {}).filter(([, v]) => typeof v === 'string' && v).slice(0, 10).map(([k, v]) => (
                  <Text key={k} style={{ fontFamily: fonts.regular, fontSize: 12.5, color: 'rgba(245,241,233,0.8)', marginTop: 3 }}><Text style={{ color: dim }}>{k} : </Text>{String(v)}</Text>
                ))}
                {a.status === 'en_attente' && (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <Btn label="Approuver" I={CircleCheck} gold onPress={() => confirmAsk('Approuver cette demande ?', `${a.email}\nUn code partenaire personnel (valable 30 jours) sera généré.`, async () => {
                      const code = await call('admin_set_application', { p_id: a.id, p_status: 'approuve' });
                      if (code) showCode(a.email, code);
                      load();
                    })} />
                    <Btn label="Refuser" I={CircleX} danger onPress={() => confirmAsk('Refuser cette demande ?', a.email, async () => { await call('admin_set_application', { p_id: a.id, p_status: 'refuse' }); load(); })} />
                  </View>
                )}
              </Card>
            ))}
          </>
        )}

        {tab === 'reports' && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
              {[['nouveau', 'À traiter'], ['retire', 'Contenu retiré'], ['rejete', 'Sans suite'], ['tous', 'Tous']].map(([k, l]) => (
                <Btn key={k} label={l} gold={repFilter === k} onPress={() => setRepFilter(k)} />
              ))}
            </View>
            {!reports.length && !loading && <Text style={{ fontFamily: fonts.regular, fontSize: 14, color: dim, textAlign: 'center', marginTop: 30 }}>Aucun signalement.</Text>}
            {reports.map((r) => (
              <Card key={r.id} style={{ marginBottom: 10, borderColor: r.status === 'nouveau' ? 'rgba(229,72,77,0.5)' : 'rgba(217,183,124,0.28)' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Flag size={16} strokeWidth={1.8} color="#E5484D" />
                  <Text style={{ flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory }}>{r.reason}</Text>
                </View>
                <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginTop: 6 }}>
                  Cible : {r.target_producer || r.target_production || '—'} · par {r.reporter_email || 'anonyme'} · {date(r.created_at)}
                </Text>
                {r.status === 'nouveau' ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                    {!!r.target_producer && <Btn label="Voir" onPress={() => router.push(`/producer/${r.target_producer}`)} />}
                    <Btn label="Contenu retiré" I={CircleCheck} danger onPress={async () => { await call('admin_set_report', { p_id: r.id, p_status: 'retire' }); load(); }} />
                    <Btn label="Sans suite" onPress={async () => { await call('admin_set_report', { p_id: r.id, p_status: 'rejete' }); load(); }} />
                  </View>
                ) : <View style={{ marginTop: 8 }}><Pill label={r.status === 'retire' ? 'Contenu retiré' : 'Sans suite'} /></View>}
              </Card>
            ))}
          </>
        )}

        {tab === 'revenue' && ov && (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Kpi I={Coins} v={money(ov.gross)} l="Revenus bruts des productions" w={kw} />
              <Kpi I={Crown} v={money(ov.commission)} l="Commission Ciné Saga" w={kw} />
              <Kpi I={Users} v={money(ov.creator_net)} l="Reversé aux créateurs" w={kw} />
              <Kpi I={Inbox} v={money(ov.withdrawals_pending)} l="Retraits demandés" w={kw} accent={Number(ov.withdrawals_pending) > 0} />
              <Kpi I={Coins} v={n(ov.credits_sold)} l="Crédits vendus" w={kw} />
              <Kpi I={Film} v={n(ov.credits_spent)} l="Crédits dépensés en épisodes" w={kw} />
            </View>
            <Card style={{ marginTop: 16 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory }}>12 derniers mois</Text>
              <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 2 }}>Revenus bruts + crédits vendus</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 130, gap: 5, marginTop: 14 }}>
                {rev.map((r) => {
                  const v = Number(r.gross) + Number(r.credits_sold);
                  return (
                    <View key={r.month} style={{ flex: 1, alignItems: 'center' }}>
                      <LinearGradient colors={goldGradient} style={{ width: '100%', height: Math.max(3, (v / maxRev) * 110), borderRadius: 4, opacity: v ? 1 : 0.25 }} />
                      <Text style={{ fontFamily: fonts.regular, fontSize: 9, color: dim, marginTop: 4 }}>{new Date(r.month).toLocaleDateString('fr-FR', { month: 'narrow' })}</Text>
                    </View>
                  );
                })}
              </View>
            </Card>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: dim, marginTop: 14 }}>
              Les montants proviennent des achats validés par l’App Store et Google Play. Ils resteront à zéro tant que les paiements réels ne sont pas branchés.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}
