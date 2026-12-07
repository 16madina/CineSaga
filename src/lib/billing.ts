import { Platform, Linking } from 'react-native';
import { router } from 'expo-router';

/**
 * Modèle « Netflix » : les prix et les paiements n'existent que sur le site.
 * Dans l'app iPhone/Android : écran neutre + lien « Gérer mon compte » (sans prix ni « Acheter »).
 * Quand Apple et Google auront validé, on branchera StoreKit / Play Billing ici.
 */
export const ACCOUNT_URL = 'https://www.cinesagatv.com/shop';

/** true seulement sur le site web : on peut y afficher les prix et le bouton de paiement */
export const canShowPrices = Platform.OS === 'web';

/**
 * Affiche le lien « Gérer mon compte » dans l'app.
 * iPhone : nécessite l'autorisation Apple « External Link Account Entitlement ».
 * Si la revue Apple refuse avant cette autorisation, passer à false : l'écran reste, sans bouton.
 */
export const ACCOUNT_LINK_ENABLED = false; // à passer à true une fois l’autorisation Apple / Google obtenue

/** Ouvre la page compte : sur le web dans l'app elle-même, sinon dans le navigateur */
export function openAccount() {
  if (Platform.OS === 'web') router.push('/shop');
  else Linking.openURL(ACCOUNT_URL).catch(() => {});
}
