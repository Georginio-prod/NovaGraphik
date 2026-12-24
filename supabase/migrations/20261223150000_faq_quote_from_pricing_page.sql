-- The estimate is now worked out on the pricing page only; the Contact page takes
-- the request. To apply when that version of the site goes live. An answer already
-- rewritten in the dashboard is left alone.
update public.faq_items set
  answer = 'Calculez votre prix sur la page Grille tarifaire : ajoutez vos prestations, choisissez votre délai, puis transformez la liste en demande de devis. Vous pouvez aussi décrire votre projet sur la page Contact ou nous l''envoyer directement sur WhatsApp. Nous revenons vers vous sous 24 h avec une proposition sur mesure.',
  i18n = jsonb_set(i18n, '{en,answer}', to_jsonb(
    'Work out your price on the Pricing page: add your services, choose your deadline, then turn the list into a quote request. You can also describe your project on the Contact page or send it to us directly on WhatsApp. We get back to you within 24 hours with a tailor-made proposal.'::text))
where question = 'Comment obtenir un devis ?'
  and answer like 'Rendez-vous sur la page Contact : choisissez vos prestations%';
