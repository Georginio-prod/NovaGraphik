// Where the dashboard lives on the site. No public page links to it, and
// robots.txt does not name it: listing it there would point it out.
//
// No imports: the Edge Functions (Deno) and the site (Vite) both use this file.

export const DASHBOARD_PATH = '/espace-nova'
export const DASHBOARD_LOGIN_PATH = `${DASHBOARD_PATH}/connexion`
/** Where an invited admin chooses a password (link of the invitation e-mail). */
export const DASHBOARD_WELCOME_PATH = `${DASHBOARD_PATH}/bienvenue`

/** `dashboardPath('avis')` → '/espace-nova/avis'; `dashboardPath()` → the overview. */
export function dashboardPath(section = ''): string {
  return section ? `${DASHBOARD_PATH}/${section}` : DASHBOARD_PATH
}
