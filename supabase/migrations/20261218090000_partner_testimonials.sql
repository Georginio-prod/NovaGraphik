-- Page Partenaires : les trois avis fictifs du gabarit (Studio Visiosphere,
-- Atelier Sahel, Maison Téranga) laissent la place aux mots de nos partenaires.
-- `author_name` reprend exactement le nom du partenaire : la page s'en sert pour
-- afficher son logo à côté de l'avis. L'anglais suit tout seul (trigger
-- auto_translate_insert). Un avis se modifie ensuite dans /admin/partenaires.
delete from public.testimonials
where author_name in ('Studio Visiosphere', 'Atelier Sahel', 'Maison Téranga');

insert into public.testimonials (quote, author_name, author_role, position, visible)
select v.quote, v.author_name, v.author_role, v.position, 1
from (values
  (0, 'Pharmacie Aurore', 'Pharmacie',
   'Des supports clairs et rassurants pour nos patients, livrés dans les délais promis.'),
  (1, 'Dely Beauty House', 'Institut de beauté',
   'Une identité élégante qui reflète l''esprit de notre maison. Le résultat a dépassé nos attentes.'),
  (2, 'W3frame', 'Développement web',
   'Une équipe qui parle aussi bien design que web : nos interfaces gagnent en clarté à chaque projet mené ensemble.'),
  (3, 'Tresse Alokpa', 'Salon de tresses',
   'Nos coiffures sont enfin mises en valeur. Nos clientes nous reconnaissent tout de suite sur les réseaux.'),
  (4, 'HI Consulting Group', 'Cabinet de conseil',
   'Des supports sobres et professionnels, à la hauteur de l''image que nous voulons donner à nos clients.'),
  (5, 'AJCT', 'Association des juristes chrétiens du Togo',
   'Une communication sérieuse et accessible, qui donne de la visibilité à nos actions.'),
  (6, 'OuraGrove', 'Partenaire',
   'Écoute, réactivité et créativité : Nova Graphik a su traduire notre vision en une identité claire.'),
  (7, 'Yurimel kids', 'Articles pour bébés et enfants',
   'Des visuels doux et joyeux, fidèles à notre univers. Les parents reconnaissent notre marque au premier coup d''œil.'),
  (8, 'Coco Delight', 'Gâteaux & desserts',
   'Nos gâteaux étaient beaux, nos affiches le sont aussi maintenant. Des visuels gourmands qui donnent envie de commander.'),
  (9, 'Milky Yaourt', 'Yaourts & granola',
   'Une image fraîche et gourmande qui se remarque tout de suite. Exactement l''énergie de notre marque.')
) as v(position, author_name, author_role, quote)
where not exists (
  select 1 from public.testimonials t where t.author_name = v.author_name
);
