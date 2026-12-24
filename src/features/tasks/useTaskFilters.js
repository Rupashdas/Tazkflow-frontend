import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const KEYS = ['search', 'assignee', 'priority', 'overdue']

/** The board's and list's filters, kept in the URL. */
export function useTaskFilters() {
	const route = useRoute()
	const router = useRouter()

	const filters = computed(() => Object.fromEntries(KEYS.filter((key) => route.query[key]).map((key) => [key, route.query[key]])))

	return {
		filters,
		active: computed(() => Object.keys(filters.value).length > 0),
		setFilters: (changes) => router.replace({ query: { ...route.query, ...changes } }),
		clearFilters: () => router.replace({ query: { ...route.query, ...Object.fromEntries(KEYS.map((key) => [key, undefined])) } }),
	}
}
