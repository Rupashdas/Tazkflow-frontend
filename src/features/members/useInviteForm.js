import { computed, ref, watch } from 'vue'
import { api, endsSession, ensureCsrfCookie, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { membersCopy } from './copy'

const copy = membersCopy.inviteRows

const blank = (roleId) => ({ name: '', email: '', roleId, error: '' })

/**
 * The rows of an invite form — an email, a role and an optional name each — and sending them.
 * Shared by the setup wizard and the Invite people dialog.
 *
 * roles: a ref of the roles this person may hand out.
 */
export function useInviteForm(roles) {
	// Member is the sensible default for a teammate; every new workspace has it.
	const defaultRoleId = computed(() => {
		const role = (roles.value ?? []).find((r) => r.name === 'member') ?? roles.value?.[0]
		return role ? String(role.id) : ''
	})

	const rows = ref([blank(defaultRoleId.value), blank(defaultRoleId.value)])
	const sending = ref(false)
	const formError = ref('')

	// Roles may arrive after the rows exist; give the empty ones the default then.
	watch(defaultRoleId, (id) => {
		for (const row of rows.value) if (!row.roleId) row.roleId = id
	})

	const filled = computed(() => rows.value.filter((row) => row.email.trim() !== ''))

	const submitLabel = computed(() => {
		const count = filled.value.length
		if (count === 0) return copy.submitNone
		return count === 1 ? copy.submitOne : fill(copy.submit, { count })
	})

	function addRow() {
		rows.value.push(blank(defaultRoleId.value))
	}

	/** Pasting "a@x.com, b@y.com" fills a row each instead of one unusable row. */
	function onPaste(event, index) {
		const text = event.clipboardData?.getData('text') ?? ''
		const parts = text.split(/[\s,;]+/).filter((part) => part.includes('@'))
		if (parts.length < 2) return

		event.preventDefault()
		const roleId = rows.value[index]?.roleId || defaultRoleId.value
		rows.value.splice(index, 1, ...parts.map((email) => ({ ...blank(roleId), email })))
	}

	function reset() {
		rows.value = [blank(defaultRoleId.value), blank(defaultRoleId.value)]
		formError.value = ''
	}

	/** Sends every filled row. True when all of them went out. */
	async function send() {
		sending.value = true
		formError.value = ''
		for (const row of rows.value) row.error = ''

		let failed = 0

		try {
			await ensureCsrfCookie()

			// One request per row, so one bad address does not throw the rest away.
			for (const row of rows.value) {
				if (row.email.trim() === '') continue

				try {
					await api.post('/api/invitations', {
						// The API needs a name. The address is the honest stand-in: a guess
						// from it would greet them wrongly and end up as their account name.
						name: row.name.trim() || row.email.trim(),
						email: row.email.trim(),
						role_id: Number(row.roleId),
					})
					row.name = ''
					row.email = ''
				} catch (error) {
					// The unauthorized handler is already taking them to sign in;
					// the other rows would only fail the same way.
					if (endsSession(error)) return false

					failed += 1
					const errors = fieldErrors(error)
					row.error = errors.email ?? errors.name ?? errors.role_id ?? errorMessage(error, copy.rowFailed)
				}
			}
		} catch (error) {
			// No XSRF cookie, usually no connection: nothing was sent.
			formError.value = errorMessage(error, copy.failed)
			return false
		} finally {
			sending.value = false
		}

		if (failed > 0) formError.value = copy.partial
		return failed === 0
	}

	return { rows, sending, formError, filled, submitLabel, addRow, onPaste, reset, send }
}
