import React from 'react';
import { LegalPage } from '../components/LegalPage';
import { LEGAL } from '../legal/info';

export default function Privacy() {
  return (
    <LegalPage title="Politique de confidentialité"
      intro={`La présente politique explique quelles données ${LEGAL.company} collecte lorsque vous utilisez l'application mobile et le site ${LEGAL.site}, pourquoi nous les utilisons, avec qui elles sont partagées et comment exercer vos droits.`}
      sections={[
        { h: '1. Responsable du traitement', p: [`${LEGAL.company} est responsable du traitement de vos données. Contact : ${LEGAL.privacyEmail}.`] },
        { h: '2. Données que nous collectons', list: [
          'Données de compte : nom, adresse e-mail, mot de passe (chiffré, jamais lisible par nous), tranche d’âge déclarée.',
          'Données d’utilisation : titres regardés, progression de lecture, liste de favoris, créateurs suivis, genres préférés, téléchargements.',
          'Données d’achat : crédits, épisodes débloqués, abonnement Premium. Les paiements sont traités par nos prestataires de paiement (Mobile Money, carte) : nous ne recevons jamais vos coordonnées bancaires.',
          'Données des créateurs partenaires : nom du studio, pays, portfolio, vidéos et visuels publiés, informations nécessaires aux versements.',
          'Données techniques : modèle de l’appareil, version du système, langue, journaux d’erreurs, identifiants techniques de session.',
          'Messages que vous nous envoyez (assistance, signalements).',
        ] },
        { h: '3. Pourquoi nous les utilisons', list: [
          'Fournir le service : création du compte, lecture des vidéos, reprise là où vous vous êtes arrêté, synchronisation entre appareils.',
          'Personnaliser l’accueil et les recommandations.',
          'Gérer les achats, les crédits et l’abonnement.',
          'Permettre aux créateurs de publier, d’être suivis et rémunérés.',
          'Assurer la sécurité : prévention de la fraude, modération des contenus, traitement des signalements.',
          'Vous informer des nouveaux épisodes si vous avez activé les notifications.',
          'Respecter nos obligations légales.',
        ] },
        { h: '4. Ce que nous ne faisons pas', list: [
          'Nous ne vendons pas vos données personnelles.',
          'Nous n’utilisons pas de publicité ciblée ni de suivi entre applications (pas de « tracking » au sens d’Apple).',
          'Nous ne collectons pas votre position précise, vos contacts ni vos photos (sauf les fichiers que vous choisissez de publier).',
        ] },
        { h: '5. Partage avec des prestataires', p: ['Vos données sont partagées uniquement avec les prestataires nécessaires au fonctionnement du service, liés par contrat :'], list: [
          'Supabase : hébergement de la base de données et authentification.',
          'Vercel : hébergement du site web.',
          'Apple et Google : traitement des achats intégrés et des notifications.',
          'Les autorités, lorsque la loi l’exige.',
        ] },
        { h: '6. Durée de conservation', p: ['Vos données sont conservées tant que votre compte est actif. Lorsque vous supprimez votre compte, vos données personnelles sont effacées sous 30 jours, sauf celles que la loi nous oblige à conserver (par exemple les justificatifs comptables des achats, jusqu’à 10 ans).'] },
        { h: '7. Sécurité', p: ['Les échanges sont chiffrés (HTTPS/TLS), les mots de passe sont hachés et l’accès aux données est limité par des règles de sécurité au niveau de la base de données.'] },
        { h: '8. Mineurs', p: [`Ciné Saga est réservé aux personnes de ${LEGAL.minAge} ans et plus. Nous ne collectons pas sciemment de données concernant des enfants de moins de ${LEGAL.minAge} ans. Si vous pensez qu’un enfant nous a transmis des données, contactez-nous : nous supprimerons le compte.`] },
        { h: '9. Vos droits', p: ['Selon votre pays de résidence (RGPD, Loi 25 au Québec, LPRPDE, lois africaines sur la protection des données, etc.), vous pouvez :'], list: [
          'accéder à vos données et en obtenir une copie ;',
          'les faire corriger ;',
          'les faire supprimer (directement depuis l’application : Profil › Mon compte › Supprimer mon compte, ou depuis la page cinesagatv.com/delete-account) ;',
          'vous opposer à certains traitements ou retirer votre consentement ;',
          'déposer une plainte auprès de l’autorité de protection des données de votre pays.',
        ] },
        { h: '10. Transferts internationaux', p: ['Nos prestataires peuvent héberger des données hors de votre pays. Ces transferts sont encadrés par des garanties contractuelles appropriées.'] },
        { h: '11. Modifications', p: ['Nous pouvons modifier cette politique. En cas de changement important, nous vous en informerons dans l’application.'] },
      ]} />
  );
}
