import { computed, unref } from 'vue'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/vue-query'
import { api } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

/** The Projects page: a page at a time. Every variant shares the 'projects' prefix, so one invalidate refreshes them all. */
export function useProjects({ segment, sort, search }) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useInfiniteQuery({
		queryKey: ['workspace', slug, 'projects', 'list', { segment, sort, search }],
		enabled: computed(() => slug.value !== null),
		placeholderData: keepPreviousData,
		initialPageParam: 1,
		queryFn: async ({ pageParam }) => {
			const { data } = await api.get('/api/projects', {
				params: { page: pageParam, segment: unref(segment), sort: unref(sort), search: unref(search) || undefined },
			})
			return data
		},
		getNextPageParam: (last) => (last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
	})
}
