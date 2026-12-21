import { queryClient } from '@/lib/queryClient'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

/**
 * Forget a workspace this person can no longer open — they left it, deleted
 * it, or lost access: its cached data, its place in the workspace list, and
 * the current slug.
 */
export function forgetWorkspace(slug) {
	queryClient.removeQueries({ queryKey: ['workspace', slug] })
	// Drop it from the cached list now, so the list never shows it while the
	// fresh copy is on its way; the refetch then confirms the rest.
	queryClient.setQueryData(['workspaces'], (list) => list?.filter((item) => item.slug !== slug))
	queryClient.invalidateQueries({ queryKey: ['workspaces'] })
	useWorkspaceStore().clear()
}
