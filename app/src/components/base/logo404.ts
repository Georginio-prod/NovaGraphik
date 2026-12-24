// "404" written in the lettering of the Nova logo: the logo's own O (ring and compass)
// is the zero, between two 4s drawn with the stems and corners of its N.
// Coordinates are in the logo's own SVG space, like logoCompass.

import { LOGO_COMPASS_CENTER } from './logoCompass'

/** Part of the logo space the page shows: the mascot stands above the digits. */
export const LOGO_404_VIEW = { x: 68, y: 108, width: 352, height: 326 } as const
export const LOGO_404_VIEWBOX = `${LOGO_404_VIEW.x} ${LOGO_404_VIEW.y} ${LOGO_404_VIEW.width} ${LOGO_404_VIEW.height}`

/** The first 4 ends on its stem, like the N it takes the place of. */
export const LOGO_FOUR_BEFORE = {
  transform: 'translate(75.6 281.3)',
  d: 'M46.4 5.9A12.2 12.2 0 0 1 56.9 0L82.4 0A12.2 12.2 0 0 1 94.6 12.2L94.6 132.7A12.2 12.2 0 0 1 82.4 144.9L78.2 144.9A12.2 12.2 0 0 1 66 132.7L66 117.5A5 5 0 0 0 61 112.5L12.2 112.5A12.2 12.2 0 0 1 0 100.3L0 86.4A12.2 12.2 0 0 1 1.7 80.1ZM60.4 39.9A3 3 0 0 1 66 41.4L66 79A5 5 0 0 1 61 84L40.9 84A4 4 0 0 1 37.5 77.9Z',
} as const

export const LOGO_FOUR_AFTER = {
  transform: 'translate(299.4 281.3)',
  d: 'M46.4 5.9A12.2 12.2 0 0 1 56.9 0L82.4 0A12.2 12.2 0 0 1 94.6 12.2L94.6 79A5 5 0 0 0 99.6 84L100.4 84A12.2 12.2 0 0 1 112.6 96.2L112.6 100.3A12.2 12.2 0 0 1 100.4 112.5L99.6 112.5A5 5 0 0 0 94.6 117.5L94.6 132.7A12.2 12.2 0 0 1 82.4 144.9L78.2 144.9A12.2 12.2 0 0 1 66 132.7L66 117.5A5 5 0 0 0 61 112.5L12.2 112.5A12.2 12.2 0 0 1 0 100.3L0 86.4A12.2 12.2 0 0 1 1.7 80.1ZM60.4 39.9A3 3 0 0 1 66 41.4L66 79A5 5 0 0 1 61 84L40.9 84A4 4 0 0 1 37.5 77.9Z',
} as const

/** The logo's leaves: where its large circle crosses the letters beside the O, they turn green. */
export const LOGO_LEAF_CIRCLE = { cx: LOGO_COMPASS_CENTER.x, cy: 360, r: 82 } as const

/** Keeps the turning wheel of the compass mark, without the leaves drawn in the same path. */
export const LOGO_WHEEL_CLIP = 'M165.6 270H271.2L343.5 460H165.6Z'

/** Radius that covers the whole O, thin green circle included. */
export const LOGO_WHEEL_RADIUS = 66

/** North of the compass: a needle over the longest spoke, its round end on the hub. */
export const LOGO_NORTH = 'M234.8 279.5L240.4 366.4A5.6 5.6 0 0 1 229.2 366.4Z'
