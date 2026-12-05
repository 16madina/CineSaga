type ImageSourcePropType = number | { uri: string };

/**
 * Affiches officielles des productions.
 * 1. Déposez les fichiers dans assets/posters/ (ex. deuxieme-epouse.jpg)
 * 2. Décommentez / ajoutez la ligne correspondante ci-dessous.
 *
 * portrait  : affiche verticale 2:3 (rangées, Top 10, fiche)
 * landscape : bannière 16:9 optionnelle (Continuer à regarder) — sinon le portrait est recadré
 * hero      : visuel plein écran 9:16 optionnel pour le carrousel d'accueil — sinon le portrait est utilisé
 * hasTitle  : true si le titre est déjà intégré à l'image → l'app n'ajoute pas de titre par-dessus
 */
export type PosterSet = { portrait?: ImageSourcePropType; landscape?: ImageSourcePropType; hero?: ImageSourcePropType; hasTitle?: boolean };

export const POSTERS: Record<string, PosterSet> = {
  'deuxieme-epouse': { portrait: require('../assets/posters/deuxieme-epouse.jpg'), hasTitle: true },
  'secrets-babi':    { portrait: require('../assets/posters/secrets-babi.jpg'), hasTitle: true },
  'heritage-maudit': { portrait: require('../assets/posters/heritage-maudit.jpg'), hasTitle: true },
  'mariage-interdit':{ portrait: require('../assets/posters/mariage-interdit.jpg'), hasTitle: true },
  'revanche-aicha':  { portrait: require('../assets/posters/revanche-aicha.jpg'), hasTitle: true },
  'double-vie':      { portrait: require('../assets/posters/double-vie.jpg'), hasTitle: true },
  'prix-silence':    { portrait: require('../assets/posters/prix-silence.jpg'), hasTitle: true },
  'coeurs-brises':   { portrait: require('../assets/posters/coeurs-brises.jpg'), hasTitle: true },
};

export function posterFor(id: string, variant: 'portrait' | 'landscape' | 'hero' = 'portrait') {
  const s = POSTERS[id];
  if (!s) return { source: undefined, hasTitle: false };
  return { source: s[variant] ?? s.portrait, hasTitle: !!s.hasTitle && !(variant === 'landscape' && !s.landscape) };
}
