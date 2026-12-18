import { describe, expect, it } from 'vitest'
import { useAccessAction } from './useAccessAction'

describe('useAccessAction', () => {
  it('resolves to true when the action succeeds', async () => {
    const { run, error } = useAccessAction('Échec.')
    expect(await run(async () => 'ok')).toBe(true)
    expect(error.value).toBe('')
  })

  it('keeps the message of a failed action for the form', async () => {
    const { run, error } = useAccessAction('Échec.')
    expect(await run(async () => Promise.reject(new Error('Code incorrect.')))).toBe(false)
    expect(error.value).toBe('Code incorrect.')
  })

  it('falls back to its own message when the failure carries none', async () => {
    const { run, error } = useAccessAction('Échec.')
    await run(async () => Promise.reject('boom'))
    expect(error.value).toBe('Échec.')
  })

  it('ignores a second run while the first is busy', async () => {
    const { run, busy } = useAccessAction('Échec.')
    let finish = () => {}
    const first = run(() => new Promise<void>((resolve) => (finish = resolve)))
    expect(busy.value).toBe(true)
    expect(await run(async () => undefined)).toBe(false)
    finish()
    expect(await first).toBe(true)
  })
})
