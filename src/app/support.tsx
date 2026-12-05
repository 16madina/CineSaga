import React from 'react';
import { LegalPage } from '../components/LegalPage';
import { LEGAL } from '../legal/info';

export default function Support() {
  return (
    <LegalPage title="Aide et assistance"
      intro={`Besoin d’aide ? Notre équipe vous répond sous 48 heures ouvrées à ${LEGAL.email}.`}
      sections={[
        { h: 'Compte', list: [
          'Mot de passe oublié : sur l’écran de connexion, touchez « Mot de passe oublié ? ».',
          'Supprimer mon compte : Profil › Mon compte › Supprimer mon compte, ou cinesagatv.com/delete-account.',
        ] },
        { h: 'Achats et abonnement', list: [
          'Les achats sont gérés par Apple ou Google. Pour résilier Premium : Réglages de l’iPhone › votre nom › Abonnements, ou Google Play › Paiements et abonnements.',
          'Remboursement : reportaprobleme.apple.com ou via Google Play.',
          'Restaurer mes achats : Profil › Paiements et abonnements.',
        ] },
        { h: 'Lecture', list: [
          'Vidéo qui ne se charge pas : vérifiez votre connexion ou téléchargez l’épisode pour le regarder hors connexion.',
          'Format paysage : touchez le bouton 16:9 dans le lecteur.',
        ] },
        { h: 'Créateurs', p: ['Pour devenir créateur partenaire : Profil › Studio › Faire une demande.'] },
        { h: 'Documents', list: [
          'Politique de confidentialité : cinesagatv.com/privacy',
          'Conditions d’utilisation : cinesagatv.com/terms',
          'Règles de la communauté : cinesagatv.com/guidelines',
          'Sécurité des enfants : cinesagatv.com/child-safety',
        ] },
      ]} />
  );
}
