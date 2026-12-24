import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/** The open task lives in the URL as ?task=12, so Back closes it and the link can be shared. */
export function useTaskPanel() {
	const route = useRoute()
	const router = useRouter()

	return {
		taskId: computed(() => Number(route.query.task) || null),
		taskLink: (id) => ({ query: { ...route.query, task: id } }),
		closeTask: () => router.replace({ query: { ...route.query, task: undefined } }),
	}
}
