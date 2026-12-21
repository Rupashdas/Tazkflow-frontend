/**
 * Each role has a colour of its own, the same on every page it appears on.
 * The class names are written out in full so Tailwind can find them.
 */
const TONES = {
	gold: { bg: 'bg-tone-gold-bg', fg: 'text-tone-gold-fg', solid: 'bg-tone-gold-fg', ring: 'ring-tone-gold-fg' },
	coral: { bg: 'bg-tone-coral-bg', fg: 'text-tone-coral-fg', solid: 'bg-tone-coral-fg', ring: 'ring-tone-coral-fg' },
	violet: { bg: 'bg-tone-violet-bg', fg: 'text-tone-violet-fg', solid: 'bg-tone-violet-fg', ring: 'ring-tone-violet-fg' },
	sky: { bg: 'bg-tone-sky-bg', fg: 'text-tone-sky-fg', solid: 'bg-tone-sky-fg', ring: 'ring-tone-sky-fg' },
	lime: { bg: 'bg-tone-lime-bg', fg: 'text-tone-lime-fg', solid: 'bg-tone-lime-fg', ring: 'ring-tone-lime-fg' },
	teal: { bg: 'bg-tone-teal-bg', fg: 'text-tone-teal-fg', solid: 'bg-tone-teal-fg', ring: 'ring-tone-teal-fg' },
	pink: { bg: 'bg-tone-pink-bg', fg: 'text-tone-pink-fg', solid: 'bg-tone-pink-fg', ring: 'ring-tone-pink-fg' },
	slate: { bg: 'bg-tone-slate-bg', fg: 'text-tone-slate-fg', solid: 'bg-tone-slate-fg', ring: 'ring-tone-slate-fg' },
}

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
