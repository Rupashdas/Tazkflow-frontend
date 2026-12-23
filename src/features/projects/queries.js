import { computed, unref } from 'vue'
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/vue-query'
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

/** One project. The id may be null (AppLayout asks on every page), and then nothing is fetched. */
export function useProject(id) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)
	const key = computed(() => (unref(id) ? Number(unref(id)) : null))

	return useQuery({
		queryKey: ['workspace', slug, 'projects', key],
		enabled: computed(() => slug.value !== null && key.value !== null),
		queryFn: async () => {
			const { data } = await api.get(`/api/projects/${key.value}`)
			return data.data
		},
	})
}

/** The sidebar's short list: the eight newest projects, by name. "Projects" above it leads to the rest. */
export function useProjectNav() {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'projects', 'nav'],
		enabled: computed(() => slug.value !== null),
		queryFn: async () => {
			const { data } = await api.get('/api/projects', { params: { per_page: 8 } })
			return data.data.toSorted((a, b) => a.name.localeCompare(b.name))
		},
	})
}
