-- La page Partenaires filtre les retours publiés sur `visible` : sans droit de
-- lecture sur cette colonne, la demande des visiteurs était refusée (401) et
-- aucun retour publié ne s'affichait. La règle feedback_read ne leur montre
-- toujours que les lignes publiées.
grant select (visible) on public.feedback to anon;
