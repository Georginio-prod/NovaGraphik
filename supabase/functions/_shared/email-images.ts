// The images of the e-mail header, sent inside each e-mail: most mail apps show
// them without asking, unlike images they would have to download.

import { type InlineImage, SITE_HOST } from './email.ts'
import { COMPASS_CONTENT_ID, LOGO_CONTENT_ID } from './email-template.ts'

// Files of app/public/assets/email.
const HEADER_IMAGES = [
  { filename: 'en-tete-logo.png', contentId: LOGO_CONTENT_ID },
  { filename: 'en-tete-boussole.png', contentId: COMPASS_CONTENT_ID },
]
const IMAGE_TYPE = 'image/png'
const DOWNLOAD_TIMEOUT_MS = 4000

let loadedImages: InlineImage[] | undefined

/**
 * Downloaded once per function instance. An e-mail without its logo is better than
 * no e-mail: when the site is unreachable the list is empty and the next call retries.
 */
export async function loadHeaderImages(): Promise<InlineImage[]> {
  try {
    loadedImages ??= await Promise.all(HEADER_IMAGES.map(downloadImage))
    return loadedImages
  } catch (error) {
    console.error('E-mail envoyé sans logo : images indisponibles.', error)
    return []
  }
}

async function downloadImage({ filename, contentId }: (typeof HEADER_IMAGES)[number]): Promise<InlineImage> {
  const url = `https://${SITE_HOST}/assets/email/${filename}`
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  // The site answers unknown addresses with its home page, not with a 404.
  const type = response.headers.get('Content-Type') ?? ''
  if (!response.ok || !type.startsWith(IMAGE_TYPE)) throw new Error(`${url} : ${response.status} ${type}`)
  return { filename, contentId, contentType: IMAGE_TYPE, content: toBase64(new Uint8Array(await response.arrayBuffer())) }
}

function toBase64(bytes: Uint8Array): string {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
}
