import { createSSRApp } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'
import NButton from './NButton.vue'

const render = (props: Record<string, string>) => {
  const page = { template: '' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:path(.*)*', component: page }] })
  return renderToString(createSSRApp(NButton, props).use(router))
}

describe('NButton', () => {
  it('gives a page link its address, for the keyboard, new tabs and search engines', async () => {
    expect(await render({ to: '/contact' })).toMatch(/^<a href="\/contact"/)
  })

  it('leads out of the router with a plain link', async () => {
    expect(await render({ href: 'tel:+22890000000' })).toMatch(/^<a href="tel:\+22890000000"/)
  })

  it('is a button without a destination', async () => {
    expect(await render({})).toMatch(/^<button/)
  })
})
