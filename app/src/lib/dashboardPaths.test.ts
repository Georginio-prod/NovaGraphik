import { describe, expect, it } from 'vitest'
import { DASHBOARD_LOGIN_PATH, DASHBOARD_PATH, DASHBOARD_WELCOME_PATH, dashboardPath } from './dashboardPaths'

describe('dashboardPath', () => {
  it('leads to the overview without a section', () => {
    expect(dashboardPath()).toBe(DASHBOARD_PATH)
  })

  it('puts a section under the dashboard', () => {
    expect(dashboardPath('avis')).toBe(`${DASHBOARD_PATH}/avis`)
  })

  it('keeps the sign-in pages under the dashboard, away from /admin', () => {
    expect(DASHBOARD_LOGIN_PATH.startsWith(`${DASHBOARD_PATH}/`)).toBe(true)
    expect(DASHBOARD_WELCOME_PATH.startsWith(`${DASHBOARD_PATH}/`)).toBe(true)
    expect(DASHBOARD_PATH).not.toBe('/admin')
  })
})
