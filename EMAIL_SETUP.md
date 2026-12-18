# E-mails du site — Resend + fonctions Supabase `send-quote` et `notify-order`

Deux fonctions Edge envoient des e-mails **brandés** (logo Nova en haut) via
**Resend**, depuis **contact@novagraphikvisu.com** :

- `send-quote` : le formulaire « Demander un devis » envoie la demande (avec un
  bouton vert « Télécharger la pièce jointe ») à **contact@novagraphikvisu.com**.
- `notify-order` : une commande passée avec un code promo Nova prévient Nova, le
  commerçant de la promotion (`merchant_email`, s'il est renseigné) et le client.

## Comment ça marche (devis)
1. Le client remplit le formulaire (et peut joindre un fichier).
2. Le fichier est uploadé dans le bucket Supabase **`quote-files`** (public, max 10 Mo).
3. Le front appelle la fonction Edge **`send-quote`** (`supabase.functions.invoke`).
4. La fonction construit l'e-mail HTML brandé et l'envoie via **Resend**.
5. Repli automatique sur **FormSubmit** si la fonction est indisponible. Le site
   n'affiche « Demande envoyée » que si FormSubmit confirme l'envoi (`success`).

La clé Resend est stockée comme **secret** des fonctions (`RESEND_API_KEY`), jamais
exposée au navigateur.

## Fichiers
- Expéditeur, adresse de réception et envoi Resend (partagés) : `supabase/functions/_shared/email.ts`
- Design commun (en-tête, tableaux, boutons) : `supabase/functions/_shared/email-template.ts`
- Contenu de chaque e-mail : `send-quote/quote-email.ts`, `send-feedback/feedback-email.ts`,
  `notify-order/order-emails.ts`, `manage-admins/invitation-email.ts` (testés par `app/src/lib/emails.test.ts`)
- Logo et boussole de l'en-tête : `app/public/assets/email/`. Ils sont joints à chaque e-mail
  (`_shared/email-images.ts`), car les messageries masquent les images à télécharger.
  Certaines bloquent aussi les images jointes : le logo est alors écrit en HTML, dessous.
  Mettre le site en ligne avant les fonctions si ces images changent.

## Domaine d'envoi `novagraphikvisu.com` (obligatoire)
Resend n'envoie depuis `contact@novagraphikvisu.com` que si le domaine est
**vérifié** dans Resend. Sans domaine vérifié (ou avec l'adresse de test
`onboarding@resend.dev`), Resend refuse tout destinataire autre que le
propriétaire du compte : le commerçant et le client ne reçoivent rien.

1. Resend → **Domains → Add Domain** → `novagraphikvisu.com`.
2. Dans le DNS Hostinger, ajouter les enregistrements fournis par Resend :
   - TXT `resend._domainkey` (DKIM) ;
   - MX et TXT sur le sous-domaine `send` (SPF de Resend).

   Ne pas modifier les MX et le SPF de la racine (`@`) : ils servent à la boîte
   mail Hostinger.
3. Cliquer sur **Verify** dans Resend et attendre le statut **Verified**.

L'expéditeur se change à un seul endroit : `EMAIL_FROM` dans `_shared/email.ts`.

## Re-déployer les fonctions (si modifiées)
```bash
supabase functions deploy send-quote --project-ref iksyoxumzctnwxeziiad --no-verify-jwt
supabase functions deploy notify-order --project-ref iksyoxumzctnwxeziiad --no-verify-jwt
supabase functions deploy send-feedback --project-ref iksyoxumzctnwxeziiad --no-verify-jwt
# changer la clé Resend :
supabase secrets set RESEND_API_KEY=re_xxx --project-ref iksyoxumzctnwxeziiad
```
(Le CLI utilise la variable d'env `SUPABASE_ACCESS_TOKEN`. Pas besoin de Docker pour
déployer. Le dossier `_shared` est intégré automatiquement à chaque fonction.)

Un envoi refusé par Resend apparaît dans les journaux des fonctions (Supabase →
Edge Functions → Logs) avec le statut HTTP et la réponse de Resend.

## Newsletter (bloc « S'abonner »)
Les inscriptions sont dans la table Supabase `subscribers` (Table Editor → export).
