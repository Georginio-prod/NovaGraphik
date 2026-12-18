import { ref } from 'vue'

/**
 * One action of an access page (sign in, check a code…): runs once at a time
 * and keeps its error message for the form. Resolves to whether it succeeded.
 */
export function useAccessAction(fallbackMessage: string) {
  const busy = ref(false)
  const error = ref('')

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    error.value = ''
    try {
      await action()
      return true
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : fallbackMessage
      return false
    } finally {
      busy.value = false
    }
  }

  return { busy, error, run }
}
