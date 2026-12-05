import React from 'react';
import { LegalPage } from '../components/LegalPage';
import { LEGAL } from '../legal/info';

export default function Terms() {
  return (
    <LegalPage title="Conditions d’utilisation"
      intro={`Les présentes conditions régissent l’utilisation de l’application ${LEGAL.company} et du site ${LEGAL.site}. En créant un compte, vous les acceptez.`}
      sections={[
        { h: '1. Le service', p: ['Ciné Saga est une plateforme de streaming de films et séries africains et francophones, ouverte aux créateurs qui peuvent y publier des productions traditionnelles ou réalisées avec l’aide de l’intelligence artificielle.'] },
        { h: '2. Âge minimum', p: [`Ciné Saga est réservé aux adultes : vous devez avoir au moins ${LEGAL.minAge} ans (ou l’âge de la majorité dans votre pays s’il est plus élevé) pour créer un compte et utiliser le service. Nous pouvons fermer tout compte dont nous apprenons qu’il appartient à une personne mineure.`] },
        { h: '3. Votre compte', list: [
          'Vous fournissez des informations exactes et gardez votre mot de passe confidentiel.',
          'Vous êtes responsable de l’activité réalisée depuis votre compte.',
          'Vous pouvez supprimer votre compte à tout moment depuis l’application.',
        ] },
        { h: '4. Achats, crédits et abonnement', list: [
          'Certains épisodes se débloquent avec des crédits ; l’abonnement Premium donne accès au catalogue Premium.',
          'Les achats dans l’application sont traités par Apple ou Google, selon leurs conditions. Les remboursements relèvent de leurs procédures.',
          'L’abonnement se renouvelle automatiquement sauf résiliation au moins 24 heures avant la fin de la période, depuis les réglages de votre compte Apple ou Google.',
          'Les crédits n’ont pas de valeur monétaire, ne sont pas remboursables ni transférables.',
        ] },
        { h: '5. Utilisation autorisée', p: ['Les contenus sont réservés à un usage personnel et non commercial. Il est interdit de copier, enregistrer, rediffuser, contourner les protections techniques ou utiliser le service de manière automatisée.'] },
        { h: '6. Contenus publiés par les créateurs', list: [
          'Les créateurs garantissent détenir tous les droits sur ce qu’ils publient (images, musique, voix, personnes filmées, éléments générés par IA).',
          'Ils accordent à Ciné Saga une licence non exclusive pour héberger, diffuser et promouvoir leurs productions sur la plateforme, pour la durée de leur publication.',
          'Les contenus générés ou assistés par IA doivent être déclarés comme tels.',
          'Les conditions de rémunération sont précisées dans le contrat de créateur partenaire.',
        ] },
        { h: '7. Règles de la communauté', p: ['Tous les utilisateurs s’engagent à respecter nos Règles de la communauté (cinesagatv.com/guidelines). Tolérance zéro pour les contenus abusifs : nous pouvons retirer un contenu, suspendre ou fermer un compte sans préavis en cas de manquement.'] },
        { h: '8. Signalement', p: ['Vous pouvez signaler un contenu ou un créateur directement dans l’application. Nous examinons chaque signalement sous 24 heures et retirons les contenus illicites.'] },
        { h: '9. Propriété intellectuelle', p: ['La marque Ciné Saga, le design et le logiciel sont protégés. Signalez toute atteinte à vos droits d’auteur à ' + LEGAL.email + '.'] },
        { h: '10. Responsabilité', p: ['Le service est fourni « en l’état ». Nous faisons nos meilleurs efforts pour assurer sa disponibilité mais ne pouvons garantir l’absence d’interruptions. Rien dans ces conditions ne limite les droits que vous accorde la loi applicable aux consommateurs.'] },
        { h: '11. Résiliation', p: ['Vous pouvez cesser d’utiliser le service à tout moment. Nous pouvons suspendre un compte qui enfreint ces conditions.'] },
        { h: '12. Modifications et droit applicable', p: ['Nous pouvons modifier ces conditions ; les changements importants vous seront notifiés. Les présentes conditions sont soumises au droit applicable au siège de Ciné Saga, sans préjudice des règles protectrices de votre pays de résidence.'] },
      ]} />
  );
}
