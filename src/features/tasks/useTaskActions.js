import { useQueryClient } from '@tanstack/vue-query'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { tasksCopy } from './copy'

/** Everything that changes a task. Each action answers with the task, or null after telling the person what went wrong. */
export function useTaskActions() {
	const copy = tasksCopy.actions
	const queryClient = useQueryClient()
	const workspace = useWorkspaceStore()

	const refresh = (projectId) =>
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', projectId] })

	function complain(error) {
		if (endsSession(error)) return null
		toast(Object.values(fieldErrors(error))[0] ?? errorMessage(error, copy.failed), 'error')
		return null
	}

	async function create(project, input) {
		try {
			const { data } = await api.post(`/api/projects/${project.id}/tasks`, input)
			await refresh(project.id)
			return data.data
		} catch (error) {
			return complain(error)
		}
	}

	return { create }
}
