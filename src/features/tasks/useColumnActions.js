import { useQueryClient } from '@tanstack/vue-query'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { tasksCopy } from './copy'

/** Changes to a project's columns. `project` is a function, so it always reads the current one. */
export function useColumnActions(project) {
	const copy = tasksCopy.column
	const queryClient = useQueryClient()
	const workspace = useWorkspaceStore()
	const url = (path = '') => `/api/projects/${project().id}/columns${path}`

	// The project's key covers its tasks too. A task opened on its own is kept apart,
	// and deleting or re-meaning a column changes it, so those are marked old as well.
	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', project().id] }),
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks'] }),
			// Re-meaning or deleting a column changes how many tasks count as done,
			// which the Projects card shows. Its key ends in 'list', not in an id.
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', 'list'] }),
		])

	return {
		/** Answers with the errors per field, or an empty object. */
		async save(column, input) {
			try {
				await (column ? api.patch(url(`/${column.id}`), input) : api.post(url(), input))
				await refresh()
				return {}
			} catch (error) {
				const errors = fieldErrors(error)
				return Object.keys(errors).length ? errors : { form: endsSession(error) ? '' : errorMessage(error, copy.failed) }
			}
		},

		/** step is -1 (left) or 1 (right). */
		async shift(column, step) {
			const ids = project().columns.map((other) => other.id)
			const from = ids.indexOf(column.id)
			ids.splice(from + step, 0, ...ids.splice(from, 1))
			try {
				await api.put(url('/order'), { ids })
			} catch (error) {
				if (!endsSession(error)) toast(errorMessage(error, copy.failed), 'error')
			}
			await refresh()
		},

		/** Answers with what went wrong, or an empty string. */
		async remove(column, moveTo) {
			try {
				await api.delete(url(`/${column.id}`), { data: { move_to: moveTo } })
				await refresh()
				return ''
			} catch (error) {
				return endsSession(error) ? '' : errorMessage(error, copy.failed)
			}
		},
	}
}
