import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, Switch, ActivityIndicator, Alert, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Send, Smartphone, BellRing, MailOpen, Moon, Repeat, Sparkles, Clock, UserX, Save } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { useCatalog } from '../../catalog';
import { productions } from '../../data';
import { useStore } from '../../store';
import { colors, fonts, goldGradient } from '../../theme';

const dim = 'rgba(245,241,233,0.6)';
const border = 'rgba(217,183,124,0.28)';

/** Messages prêts à l'emploi (inspirés des applis de mini-séries : suspense, gratuité, rendez-vous) */
const TEMPLATES: { l: string; t: string; b: string }[] = [
  { l: 'Nouvelle série', t: '🎬 Nouvelle série sur Ciné Saga', b: 'Elle vient de sortir : le premier épisode est gratuit. Ne ratez pas le début !' },
  { l: 'Soirée cinéma', t: 'Votre soirée cinéma est prête 🍿', b: 'Les meilleures séries africaines vous attendent ce soir sur Ciné Saga.' },
  { l: 'Week-end', t: 'Ce week-end, on regarde quoi ? 📺', b: 'Découvrez les séries les plus regardées de la semaine.' },
  { l: 'Épisodes offerts', t: 'Épisodes offerts 🎁', b: 'Regardez gratuitement les premiers épisodes de nos nouveautés.' },
  { l: 'Grand final', t: 'Le grand final est arrivé 🔥', b: 'Tout se joue dans ce dernier épisode. Qui va s’en sortir ?' },
  { l: 'Suspense', t: 'Vous ne devinerez jamais la suite… 😱', b: 'Le rebondissement de la semaine vous attend. Venez voir !' },
  { l: 'Sélection', t: 'On a choisi pour vous 💛', b: 'Une sélection de séries qui devraient vous plaire.' },
  { l: 'Créateurs', t: 'Créateurs, publiez sur Ciné Saga 🎥', b: 'Déposez votre série et touchez des milliers de spectateurs.' },
];

const AUDIENCES: [string, string][] = [
  ['tous', 'Tout le monde'], ['actifs', 'Actifs (7 j)'], ['inactifs', 'Inactifs (7 j +)'],
  ['en_cours', 'Séries en cours'], ['createurs', 'Créateurs'], ['moi', 'Moi (test)'],
];

const AUTO: Record<string, { l: string; d: string; I: any; delays?: number[] }> = {
  reprise_1: { l: 'Reprendre la série · 1er rappel', d: 'Quelqu’un a commencé une série sans la finir', I: Repeat, delays: [1, 2, 3, 6, 12] },
  reprise_2: { l: 'Reprendre la série · 2e rappel', d: 'S’il n’est toujours pas revenu', I: Repeat, delays: [12, 24, 48, 72] },
  inactif_3j: { l: 'Relance · inactif', d: 'Personne qui n’a rien regardé depuis…', I: UserX, delays: [48, 72, 96, 120] },
  inactif_7j: { l: 'Relance · longue absence', d: 'Dernière tentative pour le faire revenir', I: UserX, delays: [120, 168, 240, 336] },
  nouvelle_serie: { l: 'Nouvelle série publiée', d: 'Envoyé à tout le monde à la publication (sinon, seulement aux abonnés de la chaîne)', I: Sparkles },
  nouvel_episode: { l: 'Nouvel épisode', d: 'Ceux qui suivent la série, la chaîne ou l’ont commencée', I: BellRing },
};

const hours = (h: number) => (h < 24 ? `${h} h` : h % 24 === 0 ? `${h / 24} j` : `${h} h`);

function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[{ borderRadius: 18, borderWidth: 1, borderColor: border, backgroundColor: 'rgba(22,18,15,0.85)', padding: 14 }, style]}>{children}</View>;
}
function H({ children }: { children: React.ReactNode }) {
  return <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.ivory, marginTop: 22, marginBottom: 10 }}>{children}</Text>;
}
function Chip({ l, on, onPress }: { l: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={() => { Haptics.selectionAsync().catch(() => {}); onPress(); }}
      style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, justifyContent: 'center', backgroundColor: on ? colors.gold : 'rgba(25,25,31,0.7)', borderWidth: 1, borderColor: on ? colors.gold : 'rgba(217,183,124,0.3)' }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: 12.5, color: on ? colors.black : colors.ivory }}>{l}</Text>
    </Pressable>
  );
}
const inputStyle = { color: colors.ivory, fontFamily: fonts.regular, fontSize: 14.5, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: border, backgroundColor: 'rgba(255,255,255,0.04)' } as const;

function GoldBtn({ label, I, onPress, busy }: { label: string; I: any; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={busy} style={({ pressed }) => ({ opacity: pressed || busy ? 0.7 : 1 })}>
      <LinearGradient colors={goldGradient} style={{ height: 46, borderRadius: 23, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        {busy ? <ActivityIndicator color={colors.black} /> : <I size={18} strokeWidth={2} color={colors.black} />}
        <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.black }}>{label}</Text>
      </LinearGradient>
    </Pressable>
  );
}

function ask(title: string, msg: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${msg}`));
  return new Promise((r) => Alert.alert(title, msg, [{ text: 'Annuler', style: 'cancel', onPress: () => r(false) }, { text: 'Envoyer', onPress: () => r(true) }]));
}

type Auto = { key: string; enabled: boolean; title: string; body: string; delay_hours: number };

function AutomationCard({ a, onSaved }: { a: Auto; onSaved: (msg: string) => void }) {
  const meta = AUTO[a.key] ?? { l: a.key, d: '', I: BellRing };
  const [v, setV] = useState(a);
  const [busy, setBusy] = useState(false);
  const dirty = v.title !== a.title || v.body !== a.body || Number(v.delay_hours) !== Number(a.delay_hours);
  const save = async (patch: Partial<Auto>) => {
    setBusy(true);
    const { error } = await supabase.rpc('admin_push_update_automation', { p_key: a.key, p: patch });
    setBusy(false);
    onSaved(error ? 'Enregistrement impossible' : 'Automatisation enregistrée');
  };
  return (
    <Card style={{ marginBottom: 10, opacity: v.enabled ? 1 : 0.65 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <meta.I size={19} strokeWidth={1.7} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14.5, color: colors.ivory }}>{meta.l}</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim }}>{meta.d}</Text>
        </View>
        <Switch value={v.enabled} onValueChange={(en) => { setV({ ...v, enabled: en }); save({ enabled: en }); }} trackColor={{ true: colors.gold, false: 'rgba(255,255,255,0.15)' }} thumbColor="#fff" />
      </View>
      {meta.delays && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <Clock size={14} color={dim} />
          <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginRight: 4 }}>Envoyer après</Text>
          {meta.delays.map((d) => <Chip key={d} l={hours(d)} on={Number(v.delay_hours) === d} onPress={() => setV({ ...v, delay_hours: d })} />)}
        </View>
      )}
      <TextInput value={v.title} onChangeText={(t) => setV({ ...v, title: t })} maxLength={60} style={[inputStyle, { marginTop: 12, fontFamily: fonts.semibold }]} />
      <TextInput value={v.body} onChangeText={(t) => setV({ ...v, body: t })} maxLength={180} multiline style={[inputStyle, { marginTop: 8, minHeight: 60, textAlignVertical: 'top' }]} />
      <Text style={{ fontFamily: fonts.regular, fontSize: 11, color: dim, marginTop: 6 }}>{'{serie}'} = titre de la série · {'{episode}'} = numéro de l’épisode</Text>
      {dirty && (
        <Pressable onPress={() => save({ title: v.title, body: v.body, delay_hours: v.delay_hours })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', marginTop: 10 }}>
          {busy ? <ActivityIndicator color={colors.gold} /> : <Save size={15} color={colors.gold} />}
          <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.gold }}>Enregistrer</Text>
        </Pressable>
      )}
    </Card>
  );
}

/** Administration › Notifications push : envoi manuel ciblé, modèles, automatisations et règles d'envoi */
export function PushPanel({ width }: { width: number }) {
  const s = useStore();
  useCatalog(); // se met à jour quand le catalogue est chargé
  const [ov, setOv] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('');
  const [aud, setAud] = useState('tous');
  const [busy, setBusy] = useState(false);
  const [rules, setRules] = useState<{ qs: number; qe: number; cap: number } | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_push_overview');
    if (error) { s.showToast('Chargement impossible'); return; }
    setOv(data);
    setRules({ qs: data.quiet_start, qe: data.quiet_end, cap: data.daily_cap });
  }, [s]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  const send = async () => {
    if (busy) return;
    if (!title.trim() || !body.trim()) return s.showToast('Titre et message requis');
    const audL = AUDIENCES.find(([k]) => k === aud)?.[1] ?? aud;
    if (aud !== 'moi' && !(await ask(`Envoyer à : ${audL} ?`, `« ${title.trim()} »\n${body.trim()}`))) return;
    setBusy(true);
    const { data, error } = await supabase.rpc('admin_broadcast', { p_title: title, p_body: body, p_url: url || null, p_audience: aud });
    setBusy(false);
    if (error) return s.showToast('Envoi impossible');
    s.showToast(`Envoyée à ${data} compte(s)`);
    if (aud !== 'moi') { setTitle(''); setBody(''); setUrl(''); }
    load();
  };

  const saveRules = async (next: { qs: number; qe: number; cap: number }) => {
    setRules(next);
    const { error } = await supabase.rpc('admin_push_settings', { p_quiet_start: next.qs, p_quiet_end: next.qe, p_daily_cap: next.cap });
    if (error) s.showToast('Réglage non enregistré');
  };

  if (!ov) return <ActivityIndicator color={colors.gold} style={{ marginTop: 30 }} />;
  const kw = (width - 32 - 10) / 2;
  const openRate = ov.sent_7d ? Math.round((ov.read_7d / ov.sent_7d) * 100) : 0;
  const reach = ov.users ? Math.round((ov.users_with_device / ov.users) * 100) : 0;

  return (
    <View>
      {/* Chiffres */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {[[Smartphone, `${ov.devices}`, `Téléphones inscrits (${reach} % des comptes)`], [Send, `${ov.sent_24h}`, 'Notifications envoyées (24 h)'], [MailOpen, `${openRate} %`, 'Taux d’ouverture (7 j)'], [BellRing, `${ov.sent_7d}`, 'Envoyées (7 j)']].map(([I, v, l]: any) => (
          <Card key={l} style={{ width: kw }}>
            <I size={19} strokeWidth={1.6} color={colors.gold} />
            <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ivory, marginTop: 6 }}>{v}</Text>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim }}>{l}</Text>
          </Card>
        ))}
      </View>

      {/* Envoi manuel */}
      <H>Envoyer une notification</H>
      <Card>
        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginBottom: 8 }}>Modèles prêts à l’emploi</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {TEMPLATES.map((t) => <Chip key={t.l} l={t.l} on={title === t.t} onPress={() => { setTitle(t.t); setBody(t.b); }} />)}
        </View>
        <TextInput value={title} onChangeText={setTitle} maxLength={60} placeholder="Titre" placeholderTextColor={colors.ivoryFaint} style={[inputStyle, { marginTop: 14, fontFamily: fonts.semibold }]} />
        <TextInput value={body} onChangeText={setBody} maxLength={180} multiline placeholder="Message" placeholderTextColor={colors.ivoryFaint} style={[inputStyle, { marginTop: 8, minHeight: 70, textAlignVertical: 'top' }]} />

        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 14, marginBottom: 8 }}>Ouvrir en touchant la notification</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Chip l="Accueil" on={!url} onPress={() => setUrl('')} />
          {productions.slice(0, 12).map((p) => <Chip key={p.id} l={p.title} on={url === `/series/${p.id}`} onPress={() => setUrl(`/series/${p.id}`)} />)}
        </View>

        <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 14, marginBottom: 8 }}>Destinataires</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {AUDIENCES.map(([k, l]) => <Chip key={k} l={l} on={aud === k} onPress={() => setAud(k)} />)}
        </View>
        <GoldBtn label={aud === 'moi' ? 'M’envoyer un test' : 'Envoyer'} I={Send} onPress={send} busy={busy} />
      </Card>

      {/* Automatisations */}
      <H>Envois automatiques</H>
      <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginTop: -4, marginBottom: 10 }}>
        Comme les grandes applis de mini-séries : on relance au bon moment ceux qui ont commencé une série, et ceux qui ne reviennent plus. Vérifié toutes les heures.
      </Text>
      {(ov.automations ?? []).map((a: Auto) => <AutomationCard key={a.key} a={a} onSaved={(m) => { s.showToast(m); load(); }} />)}

      {/* Règles */}
      {rules && (
        <>
          <H>Règles anti-spam</H>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Moon size={16} color={colors.gold} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }}>Heures calmes (aucun envoi automatique)</Text>
            </View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginBottom: 6 }}>Début</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[20, 21, 22, 23].map((h) => <Chip key={h} l={`${h} h`} on={rules.qs === h} onPress={() => saveRules({ ...rules, qs: h })} />)}
            </View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: dim, marginTop: 10, marginBottom: 6 }}>Fin</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[6, 7, 8, 9, 10].map((h) => <Chip key={h} l={`${h} h`} on={rules.qe === h} onPress={() => saveRules({ ...rules, qe: h })} />)}
            </View>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory, marginTop: 16, marginBottom: 6 }}>Maximum par personne et par jour</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[1, 2, 3, 4].map((c) => <Chip key={c} l={`${c}`} on={rules.cap === c} onPress={() => saveRules({ ...rules, cap: c })} />)}
            </View>
            <Text style={{ fontFamily: fonts.regular, fontSize: 11.5, color: dim, marginTop: 10 }}>Heure de Côte d’Ivoire (GMT). Les envois manuels ne sont pas limités.</Text>
          </Card>
        </>
      )}

      {/* Historique */}
      <H>Historique des envois manuels</H>
      {!(ov.history ?? []).length && <Text style={{ fontFamily: fonts.regular, fontSize: 13, color: dim }}>Aucun envoi pour l’instant.</Text>}
      {(ov.history ?? []).map((h: any, i: number) => (
        <Card key={i} style={{ marginBottom: 8 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory }} numberOfLines={1}>{h.title}</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 12.5, color: dim, marginTop: 2 }} numberOfLines={2}>{h.body}</Text>
          <Text style={{ fontFamily: fonts.regular, fontSize: 11.5, color: colors.gold, marginTop: 6 }}>
            {new Date(h.sent_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} · {h.recipients} destinataire(s) · {h.opened} ouverte(s)
          </Text>
        </Card>
      ))}
    </View>
  );
}
