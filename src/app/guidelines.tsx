import React from 'react';
import { LegalPage } from '../components/LegalPage';

export default function Guidelines() {
  return (
    <LegalPage title="Règles de la communauté"
      intro="Ciné Saga célèbre le cinéma africain et francophone. Pour que chacun s’y sente en sécurité, ces règles s’appliquent à tous les contenus publiés (vidéos, titres, descriptions, visuels, noms de chaîne)."
      sections={[
        { h: 'Contenus interdits', list: [
          'Toute exploitation ou mise en danger d’enfants, et toute sexualisation de mineurs, y compris par IA (signalement immédiat aux autorités).',
          'Pornographie et nudité explicite.',
          'Violence gratuite, gore, glorification du terrorisme ou de groupes violents.',
          'Discours haineux, harcèlement, menaces, discrimination (origine, ethnie, religion, genre, orientation, handicap…).',
          'Incitation à l’automutilation, au suicide ou aux troubles alimentaires.',
          'Arnaques, fraude, usurpation d’identité, faux comptes.',
          'Contenus volés : films, séries, musiques ou images dont vous n’avez pas les droits.',
          'Deepfakes trompeurs d’une personne réelle sans son consentement.',
          'Désinformation pouvant causer un préjudice réel.',
        ] },
        { h: 'Contenus générés par IA', list: [
          'Ils sont autorisés et bienvenus, à condition d’être déclarés comme tels lors de la publication.',
          'Ils doivent respecter les mêmes règles que tout autre contenu.',
          'L’utilisation du visage ou de la voix d’une personne réelle exige son autorisation écrite.',
        ] },
        { h: 'Classification d’âge', p: ['Chaque production doit indiquer une classification (Tous publics, 13+, 16+, 18+). Les thèmes sensibles (violence, peur, sujets adultes) doivent être signalés. L’application étant réservée aux adultes, la classification sert à informer le public. Une classification incorrecte peut entraîner le retrait du contenu.'] },
        { h: 'Signaler', p: ['Utilisez le bouton « Signaler » sur la page d’un créateur ou d’une production. Chaque signalement est examiné sous 24 heures. Vous pouvez aussi bloquer un créateur pour ne plus voir ses contenus.'] },
        { h: 'Sanctions', list: [
          'Retrait du contenu concerné.',
          'Avertissement, puis suspension temporaire.',
          'Fermeture définitive du compte et retenue des revenus issus de contenus illicites.',
          'Signalement aux autorités compétentes lorsque la loi l’exige.',
        ] },
      ]} />
  );
}
