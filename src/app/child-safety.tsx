import React from 'react';
import { LegalPage } from '../components/LegalPage';
import { LEGAL } from '../legal/info';

export default function ChildSafety() {
  return (
    <LegalPage title="Normes de sécurité des enfants"
      intro={`${LEGAL.company} applique une tolérance zéro envers les abus et l’exploitation sexuels d’enfants (CSAE) ainsi que les contenus pédopornographiques (CSAM).`}
      sections={[
        { h: 'Nos engagements', list: [
          'Interdiction absolue de tout contenu, comportement ou message qui sexualise, exploite ou met en danger un mineur, y compris les contenus générés par IA.',
          'Modération des productions publiées par les créateurs avant et après leur mise en ligne.',
          `Accès au service réservé aux personnes de ${LEGAL.minAge} ans et plus.`,
          'Retrait immédiat de tout contenu signalé comme CSAM et fermeture définitive du compte concerné.',
          'Signalement aux autorités compétentes et aux organismes spécialisés (par exemple le NCMEC ou l’autorité nationale compétente), conformément à la loi.',
          'Conservation des éléments de preuve requis par la loi et coopération avec les forces de l’ordre.',
        ] },
        { h: 'Signaler un problème', list: [
          'Dans l’application : bouton « Signaler » sur la page du créateur ou de la production.',
          `Par e-mail : ${LEGAL.safetyEmail} (traitement prioritaire).`,
          'En cas de danger immédiat pour un enfant, contactez d’abord la police de votre pays.',
        ] },
        { h: 'Point de contact', p: [`Responsable de la sécurité des enfants : équipe Confiance et sécurité de ${LEGAL.company} — ${LEGAL.safetyEmail}.`] },
      ]} />
  );
}
