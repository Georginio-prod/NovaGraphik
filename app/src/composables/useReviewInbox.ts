import { computed, ref } from 'vue'
import { api } from '@/lib/api'
import type { Review } from '@/lib/api'

const LOAD_ERROR = 'Impossible de charger les avis.'

// Admin: every review left on the site, published or not (needs a session).
export function useReviewInbox() {
  const items = ref<Review[]>([])
  const loading = ref(false)
  const error = ref('')

  const pendingCount = computed(() => items.value.filter((review) => !review.visible).length)

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const { items: reviews } = await api.get<{ items: Review[] }>('/admin/reviews')
      items.value = reviews
    } catch {
      error.value = LOAD_ERROR
    } finally {
      loading.value = false
    }
  }

  /** Shows the review on the site, or takes it off. Resolves to whether it was saved. */
  async function setPublished(id: number, isPublished: boolean): Promise<boolean> {
    error.value = ''
    try {
      const { item } = await api.put<{ item: Review }>(`/admin/reviews/${id}`, { visible: isPublished })
      items.value = items.value.map((review) => (review.id === id ? item : review))
      return true
    } catch (cause) {
      error.value = `L’avis n’a pas pu être ${isPublished ? 'publié' : 'retiré'} : ${(cause as Error).message}`
      return false
    }
  }

  async function remove(id: number) {
    error.value = ''
    try {
      await api.del(`/admin/reviews/${id}`)
      items.value = items.value.filter((review) => review.id !== id)
    } catch (cause) {
      error.value = `L’avis n’a pas pu être supprimé : ${(cause as Error).message}`
    }
  }

  return { items, loading, error, pendingCount, load, setPublished, remove }
}
