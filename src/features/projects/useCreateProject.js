import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'

export const DEFAULT_PROJECT_COLOR = 'sky'

/**
 * Creates a project, then opens it. The wizard and the "New project" dialog share this.
 *
 * `failed`, `madeNotOpened` and `nameRequired` are the caller's messages.
 * `replace` keeps the form out of the browser history.
 */
export function useCreateProject({ failed, madeNotOpened, nameRequired, replace = false }) {
	const router = useRouter()
	const queryClient = useQueryClient()
	const workspace = useWorkspaceStore()

	const saving = ref(false)
	const errors = ref({})
	const formError = ref('')

	// The id of a project that already exists. Opening its page can still fail (a
	// page file that is gone after a deploy), and the form is then still on screen:
	// pressing the button again must open that project, never create a second one.
	let made = null

	// Each use of the form carries a ticket, and reset() starts a new one. A create
	// still in flight from the previous use would otherwise leave its project's id
	// on a form that is now about a different project, and the next press would
	// open that older project instead of creating the one just typed.
	let use = 0

	/** True once the person is on the project's page. */
	async function create(fields) {
		if (saving.value) return false
		// Said on the field rather than by dimming the button: a disabled button
		// drops out of the tab order, so someone on the keyboard cannot reach it
		// to find out why pressing it does nothing.
		if (fields.name.trim() === '') {
			errors.value = { name: nameRequired }
			formError.value = ''
			return false
		}
		saving.value = true
		errors.value = {}
		formError.value = ''
		const mine = use
		try {
			if (made === null) {
				try {
					const { data } = await api.post('/api/projects', { ...fields, name: fields.name.trim() })
					queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
					// The form was closed and opened again while this was in flight. The
					// project was made and the refreshed list shows it, but this form is
					// about another one now, so it is neither kept here nor opened.
					if (mine !== use) return false
					made = data.data.id
				} catch (error) {
					if (endsSession(error) || mine !== use) return false
					errors.value = fieldErrors(error)
					// An error on a field the form does not show would otherwise be silent.
					if (!errors.value.name && !errors.value.description) formError.value = errorMessage(error, failed)
					return false
				}
			}

			// Its own catch: the project exists, so this must not read as a failed create.
			try {
				// A navigation that was cancelled resolves with the reason instead of throwing.
				return !(await router.push({ path: `/${workspace.slug}/projects/${made}`, replace }))
			} catch {
				formError.value = madeNotOpened
				return false
			}
		} finally {
			saving.value = false
		}
	}

	/** For a form that is used again: the next press creates a new project. */
	function reset() {
		use += 1
		made = null
		errors.value = {}
		formError.value = ''
	}

	return { saving, errors, formError, create, reset }
}
