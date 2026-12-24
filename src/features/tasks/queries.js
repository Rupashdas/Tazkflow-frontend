import { computed, unref } from 'vue'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { api } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

/**
 * Every task of a project, in board order. Under the project's own key, so refreshing
 * the project refreshes these. The whole answer is kept, not just `data`: a board has a
 * ceiling, and `meta.truncated` is how the screen knows it is showing less than the whole.
 * The filters end the key and go to the API, so each set of them has an answer of its own.
 */
export function useTasks(projectId, filters, when = null) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'projects', projectId, 'tasks', filters],
		// `when` is for a second caller that wants the same board for its own reason and
		// only sometimes: the one the screen shows always asks, and passes nothing.
		enabled: computed(() => slug.value !== null && (when === null || unref(when))),
		// The last answer stays up while a new filter loads, so the board does not blank.
		placeholderData: keepPreviousData,
		queryFn: async () => {
			const { data } = await api.get(`/api/projects/${unref(projectId)}/tasks`, { params: unref(filters) })
			return data
		},
	})
}

export function useTask(id) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'tasks', id],
		enabled: computed(() => slug.value !== null && Boolean(unref(id))),
		queryFn: async () => {
			const { data } = await api.get(`/api/tasks/${unref(id)}`)
			return data.data
		},
	})
}
