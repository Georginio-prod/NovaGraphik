// The look of every e-mail the site sends: navy header with the Nova logo and the
// compass, white body, light footer. Tables and inline styles only: mail apps
// ignore most modern CSS, and some (Gmail with a non-Google address) the whole
// <style> block. The inline styles must therefore suit phones on their own.
//
// No Deno API here: the site's test suite imports this file too.

export const LOGO_CONTENT_ID = 'nova-logo'
export const COMPASS_CONTENT_ID = 'nova-compass'

const COLORS = {
  navy: '#022c3d',
  ink: '#0c1a1f',
  graphite: '#41555c',
  slate: '#5d7077',
  onNavy: '#c2d2d4',
  line: '#dfe7e7',
  outline: '#9fb2b6',
  fog: '#f1f5f4',
  page: '#e9efee',
  teal: '#02735e',
  lime: '#0cf25d',
  compass: '#6dbc84',
}
const SERIF = "Georgia,'Times New Roman',serif"
const SANS = 'Helvetica,Arial,sans-serif'
const ROUNDED = "'Arial Rounded MT Bold',Helvetica,Arial,sans-serif"
// The header images include this margin.
const SIDE_PADDING = '32px'
// Nova works from Lomé: dates are given in its time zone.
const TIME_ZONE = 'Africa/Lome'

const HTML_ENTITIES: Record<string, string> = { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }

export interface EmailLayout {
  /** Plain text. */
  title: string
  /** Plain text, under the title. */
  subtitle: string
  /** HTML blocks, built with the helpers below. */
  sections: string[]
  /** Plain text. */
  footer: string
}

export interface DetailRow {
  /** Plain text. */
  label: string
  /** HTML: escape what the visitor typed. */
  value: string
}

export function escapeHtml(text: string): string {
  return text.replace(/[<>&"]/g, (character) => HTML_ENTITIES[character])
}

/** "18 décembre 2026 à 13 h 35", in Lomé. */
export function formatReceivedAt(date: Date): string {
  const day = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: TIME_ZONE }).format(date)
  const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short', timeZone: TIME_ZONE }).format(date)
  return `${day} à ${time.replace(':', '\u00a0h\u00a0')}`
}

export function renderEmail({ title, subtitle, sections, footer }: EmailLayout): string {
  return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<style>@media(max-width:520px){.button{display:block!important;margin:0 0 12px!important;text-align:center!important}}</style>
</head>
<body style="margin:0;background:${COLORS.page};font-family:${SANS}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden">
${header(title, subtitle)}
${sections.map(section).join('\n')}
<tr><td style="height:28px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:22px ${SIDE_PADDING} 26px;background:${COLORS.fog};color:${COLORS.slate};font-size:13px;line-height:20px">${escapeHtml(footer)}</td></tr>
</table></td></tr></table>
</body></html>`
}

function header(title: string, subtitle: string): string {
  return `<tr><td style="background:${COLORS.navy}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td valign="top" style="line-height:0">${logo()}</td><td align="right" valign="top" style="line-height:0">${compass()}</td></tr>
<tr><td colspan="2" style="padding:22px ${SIDE_PADDING} 32px"><h1 style="margin:0;color:#ffffff;font:normal 30px/37px ${SERIF}">${escapeHtml(title)}</h1>
<p style="margin:12px 0 0;color:${COLORS.onNavy};font-size:14px;line-height:21px">${escapeHtml(subtitle)}</p></td></tr></table></td></tr>`
}

/**
 * The logo image lies over the same logo written in HTML, and hides it. Mail apps
 * that block images show the HTML one instead. The images touch the edges of the
 * header and lose 2px on the other sides, so that the frame drawn around a blocked
 * image does not show. Outlook cannot overlay: it only gets the image.
 */
function logo(): string {
  return `<!--[if !mso]><!--><div style="max-width:0;max-height:0">${textLogo()}</div><!--<![endif]-->
<div style="width:182px;height:118px;overflow:hidden"><img src="cid:${LOGO_CONTENT_ID}" width="184" height="120" alt="" style="display:inline-block;vertical-align:top;border:0"></div>`
}

function compass(): string {
  return `<div dir="rtl" style="width:138px;height:118px;overflow:hidden"><img src="cid:${COMPASS_CONTENT_ID}" width="140" height="120" alt="" style="display:inline-block;vertical-align:top;border:0"></div>`
}

function textLogo(): string {
  // `overflow:hidden` sits the ring on the baseline of the letters, whatever the font.
  const ring = `display:inline-block;overflow:hidden;width:18px;height:18px;margin:0 2px 0 3px;border:8px solid #ffffff;border-radius:50%;color:${COLORS.compass};font:normal 22px/18px ${SANS};letter-spacing:0;text-align:center`
  return `<div style="width:148px;padding:36px 0 0 ${SIDE_PADDING};color:#ffffff;white-space:nowrap"><div style="font:bold 43px/44px ${ROUNDED};letter-spacing:-1px">N<span style="${ring}">&#10038;</span>VA</div>
<div style="padding-top:8px;font:bold 14px/16px ${ROUNDED};letter-spacing:3px">GRAPHIK<span style="font-family:${SANS};font-weight:normal;letter-spacing:1px">VISU</span></div></div>`
}

function section(html: string): string {
  return `<tr><td style="padding:32px ${SIDE_PADDING} 0">${html}</td></tr>`
}

export function heading(text: string): string {
  return `<h2 style="margin:0 0 10px;color:${COLORS.navy};font:bold 15px/22px ${SANS}">${escapeHtml(text)}</h2>`
}

/** What a visitor typed, with their line breaks. */
export function paragraph(text: string): string {
  return `<p style="margin:0;color:${COLORS.ink};font-size:16px;line-height:26px">${escapeWithLineBreaks(text)}</p>`
}

export function quotation(text: string): string {
  return `<p style="margin:0;color:${COLORS.navy};font:normal 23px/34px ${SERIF}">«&nbsp;${escapeWithLineBreaks(text)}&nbsp;»</p>`
}

function escapeWithLineBreaks(text: string): string {
  return escapeHtml(text).replace(/\r?\n/g, '<br>')
}

export function detailsTable(rows: DetailRow[]): string {
  const lastIndex = rows.length - 1
  return table(rows.map((row, index) => detailsRow(row, index === lastIndex ? '' : `border-bottom:1px solid ${COLORS.line};`)).join(''))
}

function detailsRow({ label, value }: DetailRow, border: string): string {
  const text = 'font-size:15px;line-height:22px'
  return `<tr><td style="padding:12px 12px 12px 0;${border}color:${COLORS.graphite};${text}">${escapeHtml(label)}</td><td align="right" style="padding:12px 0;${border}color:${COLORS.ink};${text}">${value}</td></tr>`
}

/** The bottom line of a `detailsTable` of prices, in large type. Plain text. */
export function totalLine(label: string, amount: string): string {
  return table(
    `<tr><td style="padding:16px 12px 0 0;color:${COLORS.navy};font-weight:bold;font-size:15px;line-height:22px">${escapeHtml(label)}</td><td align="right" style="padding:12px 0 0;color:${COLORS.navy};font:normal 28px/34px ${SERIF}">${escapeHtml(amount)}</td></tr>`,
    `border-top:2px solid ${COLORS.navy}`,
  )
}

export function promoCode(code: string): string {
  return table(
    `<tr><td align="center" style="padding:22px 20px;background:${COLORS.fog};border-radius:10px"><p style="margin:0 0 6px;color:${COLORS.graphite};font-size:14px;line-height:20px">Code promo Nova Graphik</p><p style="margin:0;color:${COLORS.navy};font:bold 26px/32px ${SANS};letter-spacing:1px">${escapeHtml(code)}</p></td></tr>`,
  )
}

function table(rows: string, style = ''): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="${style}">${rows}</table>`
}

export function link(href: string, text: string): string {
  return `<a href="${escapeHtml(href)}" style="color:${COLORS.teal};text-decoration:none">${escapeHtml(text)}</a>`
}

export function primaryButton(href: string, text: string): string {
  return button(href, text, `background:${COLORS.lime};padding:15px 26px`)
}

export function secondaryButton(href: string, text: string): string {
  return button(href, text, `background:#ffffff;padding:14px 25px;border:1px solid ${COLORS.outline}`)
}

function button(href: string, text: string, style: string): string {
  return `<a class="button" href="${escapeHtml(href)}" style="display:inline-block;margin:0 10px 12px 0;color:${COLORS.navy};font-weight:bold;font-size:15px;line-height:20px;border-radius:99px;text-decoration:none;${style}">${escapeHtml(text)}</a>`
}

export function emailLink(email: string): string {
  return link(`mailto:${email}`, email)
}

export function phoneLink(phone: string): string {
  return link(`tel:${phone.replace(/\s/g, '')}`, phone)
}

export interface Contact {
  email: string
  phone: string
  /** Subject of the reply the button opens. */
  replySubject: string
}

/** Buttons to answer a customer: by e-mail, and on WhatsApp when their number has its country code. */
export function replyButtons({ email, phone, replySubject }: Contact): string {
  const reply = primaryButton(`mailto:${email}?subject=${encodeURIComponent(replySubject)}`, 'Répondre par e-mail')
  return isInternationalNumber(phone) ? reply + secondaryButton(whatsappUrl(phone), 'Écrire sur WhatsApp') : reply
}

function isInternationalNumber(phone: string): boolean {
  return /^\+[\d\s().-]{8,}$/.test(phone)
}

function whatsappUrl(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}`
}
