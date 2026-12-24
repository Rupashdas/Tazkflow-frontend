import { computed, unref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

/**
 * Every task of a project, in board order. Under the project's own key, so refreshing
 * the project refreshes these. The whole answer is kept, not just `data`: a board has a
 * ceiling, and `meta.truncated` is how the screen knows it is showing less than the whole.
 */
export function useTasks(projectId) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'projects', projectId, 'tasks'],
		enabled: computed(() => slug.value !== null),
		queryFn: async () => {
			const { data } = await api.get(`/api/projects/${unref(projectId)}/tasks`)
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
