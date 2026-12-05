// Données fictives du prototype
export type ProductionType = 'Série' | 'Film' | 'Mini-série';
export type Origin = 'Traditionnelle' | 'Assistée par IA' | 'Générée par IA';

export interface Producer {
  id: string;
  name: string;
  country: string;
  verified: boolean;
  followers: number;
  bio: string;
  palette: [string, string];
  /** photo de la chaîne (envoyée par le créateur) */
  avatarUrl?: string;
  /** bannière de la chaîne publique */
  bannerUrl?: string;
}

export interface Episode {
  id: string;
  number: number;
  title: string;
  duration: number; // minutes
  free: boolean;
  /** vidéo Bunny Stream prête à être lue */
  playbackId?: string;
}

export interface Production {
  id: string;
  /** bande-annonce Bunny Stream prête (aperçu automatique) */
  trailerPlaybackId?: string;
  /** début (s) de l'extrait de 10 s choisi par le créateur pour l'aperçu */
  trailerStart?: number;
  /** date de mise en ligne (ISO) — sert à la rangée « Nouveautés » */
  publishedAt?: string;
  title: string;
  tagline: string;
  synopsis: string;
  type: ProductionType;
  genres: string[];
  year: number;
  age: string;
  country: string;
  languages: string[];
  origin: Origin;
  original: boolean;
  free: boolean;
  producerId: string;
  rating: number;
  vertical: boolean;
  palette: [string, string, string]; // couleurs de l'affiche
  motif: string; // icône Ionicons de l'affiche
  episodes: Episode[];
}

export const VIDEO_URL = 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';

/** Adresse de lecture d'un épisode : sa vraie vidéo Bunny si elle est prête, sinon la vidéo de démonstration */
export function videoUrl(ep?: { playbackId?: string }) {
  const { config } = require('./theme');
  return ep?.playbackId && config.bunnyCdnHost ? bunnySource(`https://${config.bunnyCdnHost}/${ep.playbackId}/playlist.m3u8`) : VIDEO_URL;
}

/**
 * Bunny Stream refuse les lectures qui ne viennent pas du site (protection anti-vol, erreur 403).
 * Le navigateur envoie l'origine tout seul ; l'app sur téléphone doit l'indiquer elle-même.
 */
export function bunnySource(uri: string) {
  const { Platform } = require('react-native');
  return Platform.OS === 'web' ? uri : { uri, headers: { Referer: 'https://www.cinesagatv.com/' } };
}

const epTitles = [
  'Le mariage', 'Le secret', 'La rencontre', 'Les soupçons', 'La vérité',
  'Le piège', 'Trahison', 'La fuite', 'Retour à Abidjan', 'Le testament',
  'Face à face', 'Le pardon',
];

function makeEpisodes(prefix: string, count: number, freeCount: number, base = 40): Episode[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-e${i + 1}`,
    number: i + 1,
    title: epTitles[i % epTitles.length],
    duration: base + ((i * 7) % 5),
    free: i < freeCount,
  }));
}

export const producers: Producer[] = [
  { id: 'babi-films', name: 'Babi Films', country: "Côte d'Ivoire", verified: true, followers: 87430, bio: "Studio abidjanais spécialisé dans les drames familiaux et les romances modernes.", palette: ['#5B1A1A', '#D9B77C'] },
  { id: 'sahel-dreams-ai', name: 'Sahel Dreams AI', country: 'Sénégal', verified: true, followers: 23110, bio: "Collectif de créateurs utilisant l'IA générative pour raconter l'Afrique de demain.", palette: ['#1D3B4A', '#D9B77C'] },
  { id: 'nollywood-nova', name: 'Nollywood Nova', country: 'Nigeria', verified: false, followers: 0, bio: 'Nouvelle maison de production indépendante. Premières sorties en 2026.', palette: ['#3A2A12', '#F1D7A4'] },
];

export const productions: Production[] = [
  {
    id: 'deuxieme-epouse', title: 'La Deuxième Épouse', tagline: "Elle pensait avoir épousé l'homme de sa vie.",
    synopsis: "Elle pensait avoir épousé l'homme de sa vie. Elle ignorait tout de sa double vie. Entre Abidjan et Paris, Awa découvre un secret qui bouleversera deux familles.",
    type: 'Série', genres: ['Drame', 'Romance'], year: 2026, age: '16+', country: "Côte d'Ivoire", languages: ['Français', 'Anglais'],
    origin: 'Traditionnelle', original: true, free: false, producerId: 'babi-films', rating: 4.8, vertical: false,
    palette: ['#7A1F1F', '#2A0E0E', '#09090B'], motif: 'rose', episodes: makeEpisodes('deuxieme-epouse', 40, 3, 42),
  },
  {
    id: 'secrets-babi', title: 'Les Secrets de Babi', tagline: 'Chaque famille a ses secrets.',
    synopsis: "Dans les quartiers chics de Cocody, trois sœurs tentent de protéger l'héritage familial tandis qu'un inconnu menace de tout révéler.",
    type: 'Série', genres: ['Suspense', 'Drame'], year: 2026, age: '13+', country: "Côte d'Ivoire", languages: ['Français'],
    origin: 'Assistée par IA', original: true, free: false, producerId: 'babi-films', rating: 4.6, vertical: true,
    palette: ['#6B3A1A', '#2B1608', '#09090B'], motif: 'key', episodes: makeEpisodes('secrets-babi', 24, 5, 3),
  },
  {
    id: 'heritage-maudit', title: "L'Héritage Maudit", tagline: 'Certains héritages se paient de sang.',
    synopsis: "À la mort du patriarche, un testament inattendu réveille une malédiction ancestrale dans un village du Bénin.",
    type: 'Série', genres: ['Fantastique', 'Drame'], year: 2025, age: '16+', country: 'Bénin', languages: ['Français', 'Fon'],
    origin: 'Générée par IA', original: false, free: false, producerId: 'sahel-dreams-ai', rating: 4.5, vertical: true,
    palette: ['#4A2A10', '#1A0F06', '#09090B'], motif: 'flame', episodes: makeEpisodes('heritage-maudit', 30, 4, 2),
  },
  {
    id: 'mariage-interdit', title: 'Mariage Interdit', tagline: "Leurs familles s'y opposent. Leur amour aussi fort.",
    synopsis: "Une avocate de Dakar et un musicien de Bamako s'aiment contre l'avis de leurs deux familles.",
    type: 'Mini-série', genres: ['Romance'], year: 2026, age: '13+', country: 'Sénégal', languages: ['Français', 'Wolof'],
    origin: 'Générée par IA', original: false, free: true, producerId: 'sahel-dreams-ai', rating: 4.4, vertical: true,
    palette: ['#5A1838', '#220818', '#09090B'], motif: 'heart', episodes: makeEpisodes('mariage-interdit', 18, 18, 2),
  },
  {
    id: 'revanche-aicha', title: "La Revanche d'Aïcha", tagline: 'Elle a tout perdu. Elle reviendra tout prendre.',
    synopsis: "Chassée de sa belle-famille, Aïcha revient dix ans plus tard à la tête d'un empire pour réclamer justice.",
    type: 'Série', genres: ['Drame', 'Suspense'], year: 2026, age: '16+', country: 'Mali', languages: ['Français', 'Bambara'],
    origin: 'Traditionnelle', original: true, free: false, producerId: 'babi-films', rating: 4.9, vertical: false,
    palette: ['#5C3A10', '#231505', '#09090B'], motif: 'diamond', episodes: makeEpisodes('revanche-aicha', 40, 3, 41),
  },
  {
    id: 'double-vie', title: 'Double Vie', tagline: 'Le jour, mari parfait. La nuit, un autre homme.',
    synopsis: "Un banquier respecté de Douala mène une seconde existence que sa femme commence à soupçonner.",
    type: 'Série', genres: ['Suspense', 'Société'], year: 2025, age: '16+', country: 'Cameroun', languages: ['Français'],
    origin: 'Assistée par IA', original: false, free: false, producerId: 'nollywood-nova', rating: 4.3, vertical: false,
    palette: ['#1E2A44', '#0B101C', '#09090B'], motif: 'eye', episodes: makeEpisodes('double-vie', 28, 3, 40),
  },
  {
    id: 'prix-silence', title: 'Le Prix du Silence', tagline: 'Se taire a un prix. Parler aussi.',
    synopsis: "Témoin d'un crime, une jeune infirmière de Lomé doit choisir entre sa sécurité et la justice.",
    type: 'Film', genres: ['Suspense', 'Action'], year: 2026, age: '16+', country: 'Togo', languages: ['Français', 'Anglais'],
    origin: 'Traditionnelle', original: true, free: false, producerId: 'babi-films', rating: 4.7, vertical: false,
    palette: ['#3A1414', '#160707', '#09090B'], motif: 'volume-mute', episodes: makeEpisodes('prix-silence', 1, 0, 108),
  },
  {
    id: 'coeurs-brises', title: 'Cœurs Brisés', tagline: "On ne guérit jamais vraiment d'un premier amour.",
    synopsis: "Quinze ans après leur rupture, Fatou et Ibrahim se retrouvent au mariage de leurs meilleurs amis.",
    type: 'Mini-série', genres: ['Romance', 'Comédie'], year: 2026, age: 'Tous', country: 'Guinée', languages: ['Français'],
    origin: 'Générée par IA', original: false, free: true, producerId: 'nollywood-nova', rating: 4.2, vertical: true,
    palette: ['#5A2440', '#200C18', '#09090B'], motif: 'heart-dislike', episodes: makeEpisodes('coeurs-brises', 25, 25, 2),
  },
];

export const byId = (id: string) => productions.find((p) => p.id === id)!;
export const producerById = (id: string) => producers.find((p) => p.id === id)!;
export const productionsOf = (producerId: string) => productions.filter((p) => p.producerId === producerId);

export const categories = [
  { name: 'Romance', icon: 'heart-outline' },
  { name: 'Drame', icon: 'sad-outline' },
  { name: 'Comédie', icon: 'happy-outline' },
  { name: 'Suspense', icon: 'finger-print-outline' },
  { name: 'Action', icon: 'flame-outline' },
  { name: 'Famille', icon: 'people-outline' },
  { name: 'Société', icon: 'business-outline' },
  { name: 'Historique', icon: 'library-outline' },
  { name: 'Fantastique', icon: 'sparkles-outline' },
] as const;

export const notifications = [
  { id: 'n1', icon: 'play-circle', title: 'Nouvel épisode disponible', body: 'La Deuxième Épouse — Épisode 13 est en ligne.', time: 'Il y a 2 h', group: 'Spectateur' },
  { id: 'n2', icon: 'film', title: 'Nouvelle production', body: 'Sahel Dreams AI a publié « Mariage Interdit ».', time: 'Hier', group: 'Spectateur' },
  { id: 'n3', icon: 'calendar', title: 'Sortie programmée', body: "La Revanche d'Aïcha — Saison 2 le 14 février.", time: 'Hier', group: 'Spectateur' },
  { id: 'n4', icon: 'receipt', title: 'Achat confirmé', body: 'Vous avez débloqué Les Secrets de Babi — Épisode 6.', time: '2 j', group: 'Spectateur' },
  { id: 'n5', icon: 'checkmark-circle', title: 'Production validée', body: '« Le Prix du Silence » a été approuvée par la modération.', time: '3 j', group: 'Studio' },
  { id: 'n6', icon: 'cash', title: 'Revenus', body: 'Vous avez gagné 1 280,50 $ ce mois-ci.', time: '5 j', group: 'Studio' },
  { id: 'n7', icon: 'wallet', title: 'Retrait effectué', body: 'Votre retrait de 1 000,00 $ a été versé.', time: '1 sem', group: 'Studio' },
];

export const transactions = [
  { id: 't1', label: 'Revenus — La Deuxième Épouse', amount: 642.2, date: '1 déc.' },
  { id: 't2', label: "Revenus — La Revanche d'Aïcha", amount: 418.1, date: '1 déc.' },
  { id: 't3', label: 'Retrait vers compte bancaire', amount: -1000, date: '28 nov.' },
  { id: 't4', label: 'Revenus — Le Prix du Silence', amount: 220.2, date: '24 nov.' },
  { id: 't5', label: 'Commission plateforme', amount: -312.4, date: '24 nov.' },
];

export const reviews = [
  { id: 'r1', name: 'Aminata K.', stars: 5, text: "Je n'ai pas pu m'arrêter. Le jeu des acteurs est incroyable !" },
  { id: 'r2', name: 'Yannick D.', stars: 4, text: "Très belle production, la photographie est digne d'un film." },
  { id: 'r3', name: 'Fatim B.', stars: 5, text: 'Enfin des séries africaines de cette qualité.' },
];
