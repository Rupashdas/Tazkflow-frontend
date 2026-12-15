import { computed } from 'vue'
import { useCan } from '@/features/workspaces/useCan'
import { useRoles } from './queries'

/**
 * The API's rule, checked here so nobody is offered what it will refuse: no
 * one acts on a role that allows more than they can do themselves.
 * Without roles.view the roles' capabilities are unknown, so nothing is held
 * back and the API's own message explains a refusal.
 */
export function useGrantableRoles() {
	const { can } = useCan()
	const { data: roles } = useRoles()

	const allowed = (role) => role.capabilities.every(can)

	/** Whether this person may act on someone holding roleRef (give it, take it away, invite with it). */
	function grantable(roleRef) {
		if (!roleRef || !can('roles.view')) return true
		// Not loaded yet: hold the controls back rather than show and then hide them.
		const role = roles.value?.find((item) => item.id === roleRef.id)
		return Boolean(role) && allowed(role)
	}

	const grantableRoles = computed(() => (roles.value ?? []).filter(allowed))

	return { roles, grantable, grantableRoles }
}
