// Ciné Saga — Design System (couleurs, typo, espacements, rayons, verre, animations)
export const colors = {
  black: '#09090B',
  anthracite: '#19191F',
  gold: '#D9B77C',
  goldDeep: '#B8904F',
  ivory: '#F5F1E9',
  ivoryDim: 'rgba(245,241,233,0.62)',
  ivoryFaint: 'rgba(245,241,233,0.38)',
  glass: 'rgba(30,28,34,0.42)',
  glassStrong: 'rgba(25,25,31,0.72)',
  glassBorder: 'rgba(245,241,233,0.12)',
  goldBorder: 'rgba(217,183,124,0.35)',
  danger: '#E0675F',
  success: '#7FCB8F',
};

export const fonts = {
  display: 'PlayfairDisplay_700Bold_Italic',
  displayRegular: 'PlayfairDisplay_600SemiBold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 };
export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 };

export const glass = {
  intensity: 40,
  tint: 'dark' as const,
};

export const motion = { fast: 180, base: 280, slow: 520 };

export const goldGradient = ['#F1D7A4', '#D9B77C', '#B8904F'] as const;

// Configurable — ne jamais coder en dur ailleurs
export const config = {
  platformCommission: 0.3,
  creditPerEpisode: 30,
  seriesUnlockDiscount: 0.4,
  currency: 'CAD',
  /** zone de diffusion Bunny Stream, ex. vz-xxxx.b-cdn.net (réglage plateforme bunny_cdn_host) */
  bunnyCdnHost: '',
};
