-- ════════════════════════════════════════════════════════════════
-- CINÉ SAGA — données de démonstration (catalogue du prototype)
-- ════════════════════════════════════════════════════════════════

insert into public.producers (slug, name, country, bio, verified) values
  ('babi-films',      'Babi Films',      'Côte d''Ivoire', 'Studio abidjanais spécialisé dans les drames familiaux et les romances modernes.', true),
  ('sahel-dreams-ai', 'Sahel Dreams AI', 'Sénégal',        'Collectif de créateurs utilisant l''IA générative pour raconter l''Afrique de demain.', true),
  ('nollywood-nova',  'Nollywood Nova',  'Nigeria',        'Nouvelle maison de production indépendante. Premières sorties en 2026.', false);

with p as (select id, slug from public.producers)
insert into public.productions
  (producer_id, slug, title, tagline, synopsis, type, origin, genres, country, languages, age_rating, release_year,
   is_original, is_free, free_episodes, vertical, rating, status, rights_confirmed, published_at)
values
  ((select id from p where slug='babi-films'), 'deuxieme-epouse', 'La Deuxième Épouse', 'Elle pensait avoir épousé l''homme de sa vie.',
   'Elle pensait avoir épousé l''homme de sa vie. Elle ignorait tout de sa double vie. Entre Abidjan et Paris, Awa découvre un secret qui bouleversera deux familles.',
   'serie', 'traditionnelle', '{Drame,Romance}', 'Côte d''Ivoire', '{fr,en}', '16+', 2026, true, false, 3, false, 4.8, 'publiee', true, now()),
  ((select id from p where slug='babi-films'), 'secrets-babi', 'Les Secrets de Babi', 'Chaque famille a ses secrets.',
   'Dans les quartiers chics de Cocody, trois sœurs tentent de protéger l''héritage familial tandis qu''un inconnu menace de tout révéler.',
   'serie', 'assistee_ia', '{Suspense,Drame}', 'Côte d''Ivoire', '{fr}', '13+', 2026, true, false, 5, true, 4.6, 'publiee', true, now()),
  ((select id from p where slug='sahel-dreams-ai'), 'heritage-maudit', 'L''Héritage Maudit', 'Certains héritages se paient de sang.',
   'À la mort du patriarche, un testament inattendu réveille une malédiction ancestrale dans un village du Bénin.',
   'serie', 'generee_ia', '{Fantastique,Drame}', 'Bénin', '{fr,fon}', '16+', 2025, false, false, 4, true, 4.5, 'publiee', true, now()),
  ((select id from p where slug='sahel-dreams-ai'), 'mariage-interdit', 'Mariage Interdit', 'Leurs familles s''y opposent. Leur amour aussi fort.',
   'Une avocate de Dakar et un musicien de Bamako s''aiment contre l''avis de leurs deux familles.',
   'mini_serie', 'generee_ia', '{Romance}', 'Sénégal', '{fr,wo}', '13+', 2026, false, true, 18, true, 4.4, 'publiee', true, now()),
  ((select id from p where slug='babi-films'), 'revanche-aicha', 'La Revanche d''Aïcha', 'Elle a tout perdu. Elle reviendra tout prendre.',
   'Chassée de sa belle-famille, Aïcha revient dix ans plus tard à la tête d''un empire pour réclamer justice.',
   'serie', 'traditionnelle', '{Drame,Suspense}', 'Mali', '{fr,bm}', '16+', 2026, true, false, 3, false, 4.9, 'publiee', true, now()),
  ((select id from p where slug='nollywood-nova'), 'double-vie', 'Double Vie', 'Le jour, mari parfait. La nuit, un autre homme.',
   'Un banquier respecté de Douala mène une seconde existence que sa femme commence à soupçonner.',
   'serie', 'assistee_ia', '{Suspense,Société}', 'Cameroun', '{fr}', '16+', 2025, false, false, 3, false, 4.3, 'publiee', true, now()),
  ((select id from p where slug='babi-films'), 'prix-silence', 'Le Prix du Silence', 'Se taire a un prix. Parler aussi.',
   'Témoin d''un crime, une jeune infirmière de Lomé doit choisir entre sa sécurité et la justice.',
   'film', 'traditionnelle', '{Suspense,Action}', 'Togo', '{fr,en}', '16+', 2026, true, false, 0, false, 4.7, 'publiee', true, now()),
  ((select id from p where slug='nollywood-nova'), 'coeurs-brises', 'Cœurs Brisés', 'On ne guérit jamais vraiment d''un premier amour.',
   'Quinze ans après leur rupture, Fatou et Ibrahim se retrouvent au mariage de leurs meilleurs amis.',
   'mini_serie', 'generee_ia', '{Romance,Comédie}', 'Guinée', '{fr}', 'Tous', 2026, false, true, 25, true, 4.2, 'publiee', true, now());

-- Épisodes (nombre, durée moyenne en minutes, épisodes gratuits)
with spec(slug, n, minutes) as (values
  ('deuxieme-epouse', 40, 42), ('secrets-babi', 24, 3), ('heritage-maudit', 30, 2), ('mariage-interdit', 18, 2),
  ('revanche-aicha', 40, 41), ('double-vie', 28, 40), ('prix-silence', 1, 108), ('coeurs-brises', 25, 2)),
titles(i, t) as (select ordinality::int, t from unnest(array[
  'Le mariage','Le secret','La rencontre','Les soupçons','La vérité','Le piège','Trahison','La fuite',
  'Retour à Abidjan','Le testament','Face à face','Le pardon']) with ordinality as t)
insert into public.episodes (production_id, season, number, title, duration_sec, is_free, status)
select pr.id,
       case when s.n > 20 and g > 20 then 2 else 1 end,
       g,
       (select t from titles where i = ((g - 1) % 12) + 1),
       (s.minutes * 60) + ((g * 7) % 5) * 60,
       pr.is_free or g <= pr.free_episodes,
       'pret'
from spec s
join public.productions pr on pr.slug = s.slug
cross join lateral generate_series(1, s.n) g;
