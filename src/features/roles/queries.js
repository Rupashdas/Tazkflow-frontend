import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { api } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

/** The roles this workspace offers, with their capabilities and how many hold each. Needs roles.view. */
export function useRoles() {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'roles'],
		enabled: computed(() => slug.value !== null),
		queryFn: async () => {
			const { data } = await api.get('/api/roles')
			return data.data
		},
	})
}

/** One role, with its capabilities and member count. */
export function useRole(id) {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'roles', id],
		enabled: computed(() => slug.value !== null),
		queryFn: async () => {
			const { data } = await api.get(`/api/roles/${id.value}`)
			return data.data
		},
	})
}

/** Everything a role can allow, grouped by module. Defined in the API's code, so it rarely changes. */
export function useCapabilities() {
	const workspace = useWorkspaceStore()
	const slug = computed(() => workspace.slug)

	return useQuery({
		queryKey: ['workspace', slug, 'capabilities'],
		enabled: computed(() => slug.value !== null),
		staleTime: Infinity,
		queryFn: async () => {
			const { data } = await api.get('/api/capabilities')
			return data.data
		},
	})
}
