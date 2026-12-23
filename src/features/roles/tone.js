import { TONES } from '@/lib/tones'

const BUILT_IN = { admin: 'coral', lead: 'violet', member: 'sky', guest: 'lime' }
const OTHERS = ['teal', 'pink', 'slate']

/**
 * The tone for a role ({ name }) or for the owner. A role someone created gets
 * one of three tones from its name, so it keeps that tone after a reload.
 */
export function roleTone(role, isOwner = false) {
	if (isOwner) return TONES.gold
	if (!role) return TONES.slate
	const builtIn = BUILT_IN[role.name]
	if (builtIn) return TONES[builtIn]
	const sum = [...(role.name ?? '')].reduce((total, char) => total + char.charCodeAt(0), 0)
	return TONES[OTHERS[sum % OTHERS.length]]
}
