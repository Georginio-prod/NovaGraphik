// The e-mail that gives a new admin their link to the dashboard.
// No Deno API here: the site's test suite imports this file too.

import { type Email, SITE_HOST } from '../_shared/email.ts'
import { paragraph, primaryButton, renderEmail } from '../_shared/email-template.ts'

export function buildInvitationEmail(to: string, welcomeUrl: string): Email {
  return {
    to,
    subject: 'Votre accès au tableau de bord Nova Graphik',
    html: renderEmail({
      title: 'Vous avez accès au tableau de bord',
      subtitle: `Nova Graphik vous invite à gérer le contenu du site ${SITE_HOST}`,
      sections: [
        paragraph(
          'Choisissez votre mot de passe avec le bouton ci-dessous. Vous activerez ensuite la double authentification avec une application comme Google Authenticator.',
        ),
        primaryButton(welcomeUrl, 'Choisir mon mot de passe'),
        paragraph('Ce lien ne sert qu’une fois et expire rapidement. S’il ne marche plus, demandez une nouvelle invitation.'),
      ],
      footer: 'Vous n’attendiez pas cet e-mail ? Ignorez-le : sans ce lien, personne ne peut utiliser votre accès.',
    }),
  }
}
