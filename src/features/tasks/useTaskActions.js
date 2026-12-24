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
		Promise.all([
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', projectId] }),
			// The card on Projects counts finished tasks, and its key ends in the string
			// 'list', which no project id can match. Without this the bar lags behind.
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', 'list'] }),
		])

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

	/** The board shows the move at once and takes it back if the API refuses. */
	async function move(task, columnId, afterId = null) {
		const queryKey = ['workspace', workspace.slug, 'projects', task.project_id, 'tasks']
		// A fetch already on its way would land on top of the move below.
		await queryClient.cancelQueries({ queryKey })
		const before = queryClient.getQueriesData({ queryKey })
		// The whole answer is cached, so `meta` has to survive the move: without it
		// the board would lose the truncation warning until the next fetch.
		queryClient.setQueriesData({ queryKey }, (board) => {
			if (!board) return board
			// One board is cached per filter combination, and this writes to all of them.
			// A board that never held this card must not gain it: that board is answering
			// a different question, and the card may well be no answer to it.
			if (!board.data.some((other) => other.id === task.id)) return board
			// splice, not toSpliced: that one wants Chrome 110 and Safari 16.4, above
			// what this app is built for, and Vite rewrites syntax but adds no methods.
			// filter has already made the copy, so this mutates nothing that is cached.
			const data = board.data.filter((other) => other.id !== task.id)
			const after = afterId === null ? -1 : data.findIndex((other) => other.id === afterId)
			// The card it was dropped after has left the board since. Let the answer
			// place it rather than guess: guessing would put it first, which is the one
			// place the person did not drop it.
			if (afterId !== null && after === -1) return board
			data.splice(after + 1, 0, { ...task, column_id: columnId })
			return { ...board, data }
		})

		try {
			const { data } = await api.post(`/api/tasks/${task.id}/move`, { column_id: columnId, after_id: afterId })
			return data.data
		} catch (error) {
			before.forEach(([key, board]) => queryClient.setQueryData(key, board))
			return complain(error)
		} finally {
			refresh(task.project_id)
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks', task.id] })
		}
	}

	async function update(task, changes) {
		try {
			const { data } = await api.patch(`/api/tasks/${task.id}`, changes)
			return data.data
		} catch (error) {
			return complain(error)
		} finally {
			refresh(task.project_id)
			queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'tasks', task.id] })
		}
	}

	async function remove(task) {
		try {
			await api.delete(`/api/tasks/${task.id}`)
			refresh(task.project_id)
			// Thrown away, not just marked old: the task is gone, so the next visit to its
			// link must ask the server rather than show the copy kept here as if it were still there.
			queryClient.removeQueries({ queryKey: ['workspace', workspace.slug, 'tasks', task.id] })
			toast(copy.deleted)
			return task
		} catch (error) {
			// A refusal usually means this board is out of date: someone else has already
			// deleted it, or the project was archived under us. Asking again settles it.
			refresh(task.project_id)
			// Laravel answers a task it cannot find with a bare “Not Found”, which tells
			// the person nothing. Here that answer has one plain meaning worth saying.
			if (error.response?.status === 404) {
				toast(copy.alreadyGone, 'error')
				return null
			}
			return complain(error)
		}
	}

	return { create, move, update, remove }
}
