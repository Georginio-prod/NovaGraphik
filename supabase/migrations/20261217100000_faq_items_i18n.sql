-- English FAQ: same layers as the other CMS tables (i18n = written by hand in
-- « Version anglaise », i18n_auto = automatic). The starting questions get
-- their English here; faq_items is not in the automatic translation yet.
alter table public.faq_items add column if not exists i18n jsonb not null default '{}'::jsonb;
alter table public.faq_items add column if not exists i18n_auto jsonb not null default '{}'::jsonb;

update public.faq_items f set i18n = jsonb_build_object('en', jsonb_build_object('question', v.question, 'answer', v.answer))
from (values
  ('Comment obtenir un devis ?', 'How do I get a quote?',
   'Go to the Contact page: choose your services and your deadline, and the estimate is calculated instantly. Leave your details and we get back to you within 24 hours with a tailor-made proposal. You can also send us your project directly on WhatsApp.'),
  ('Combien de temps faut-il pour réaliser mon projet ?', 'How long does my project take?',
   'The standard turnaround is 48 hours, at the price list rate. If you are in a hurry, express delivery in 24 hours costs 20% more. If you can wait a week, you get a 10% discount.'),
  ('La remise de 10 % s''applique-t-elle à toutes les prestations ?', 'Does the 10% discount apply to every service?',
   'No. The one-week discount applies to most services, but not to websites. The price list shows which sections it covers.'),
  ('Les prix affichés sont-ils définitifs ?', 'Are the displayed prices final?',
   'Price list amounts are starting prices, in FCFA. The final price depends on the complexity of the project, the deadline and the revisions requested. It is confirmed in your quote before work begins.'),
  ('Quelles prestations proposez-vous ?', 'What services do you offer?',
   'Visual identity (logo, brand guidelines), printed media (business cards, flyers, brochures, roll-up banners), social media visuals, motion design, web design and website creation. See our work in the portfolio.'),
  ('Combien de propositions vais-je recevoir pour mon logo ?', 'How many logo proposals will I receive?',
   'It depends on the package you choose: the Basic package includes one proposal, the Premium package includes three. Each package is detailed on the Pricing page.'),
  ('Travaillez-vous avec des clients hors de Lomé ?', 'Do you work with clients outside Lomé?',
   'Yes. We are based in Lomé, Togo, and work remotely by WhatsApp, email or phone with clients wherever they are.'),
  ('Comment profiter d''une promotion ?', 'How do I take advantage of a promotion?',
   'Current offers are on the Promotions page. Choose an offer, enter your promo code if you have one, then leave your details: we contact you to finalise the order.')
) as v(french, question, answer)
where f.question = v.french and f.i18n = '{}'::jsonb;
