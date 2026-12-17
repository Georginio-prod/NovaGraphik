import { computed, ref } from 'vue'
import { api } from '@/lib/api'
import type { Feedback } from '@/lib/api'

const LOAD_ERROR = 'Impossible de charger les retours.'

// Admin: the feedback left from « Donnez-nous votre avis » (needs a session):
// read it, publish it on the site, mark it dealt with, delete it.
export function useFeedbackInbox() {
  const items = ref<Feedback[]>([])
  const loading = ref(false)
  const error = ref('')

  const pendingCount = computed(() => items.value.filter((feedback) => !feedback.handled).length)

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const { items: received } = await api.get<{ items: Feedback[] }>('/admin/feedback')
      items.value = received
    } catch {
      error.value = LOAD_ERROR
    } finally {
      loading.value = false
    }
  }

  /** Shows the feedback on the site (which also marks it dealt with), or takes it off. */
  function setPublished(id: number, isPublished: boolean): Promise<boolean> {
    return save(id, isPublished ? { visible: true, handled: 1 } : { visible: false })
  }

  /** Marks the feedback as dealt with, or back to do. Resolves to whether it was saved. */
  function setHandled(id: number, isHandled: boolean): Promise<boolean> {
    return save(id, { handled: isHandled ? 1 : 0 })
  }

  async function save(id: number, patch: Record<string, unknown>): Promise<boolean> {
    error.value = ''
    try {
      const { item } = await api.put<{ item: Feedback }>(`/admin/feedback/${id}`, patch)
      items.value = items.value.map((feedback) => (feedback.id === id ? item : feedback))
      return true
    } catch (cause) {
      error.value = `Le retour n’a pas pu être mis à jour : ${(cause as Error).message}`
      return false
    }
  }

  async function remove(id: number) {
    error.value = ''
    try {
      await api.del(`/admin/feedback/${id}`)
      items.value = items.value.filter((feedback) => feedback.id !== id)
    } catch (cause) {
      error.value = `Le retour n’a pas pu être supprimé : ${(cause as Error).message}`
    }
  }

  return { items, loading, error, pendingCount, load, setPublished, setHandled, remove }
}
