/**
 * The eight colours a role, project, column or label can have. The names must
 * match App\Support\Tones in the backend. The class names are written out in
 * full so Tailwind can find them.
 */
export const TONES = {
	gold: { bg: 'bg-tone-gold-bg', fg: 'text-tone-gold-fg', solid: 'bg-tone-gold-fg', ring: 'ring-tone-gold-fg' },
	coral: { bg: 'bg-tone-coral-bg', fg: 'text-tone-coral-fg', solid: 'bg-tone-coral-fg', ring: 'ring-tone-coral-fg' },
	violet: { bg: 'bg-tone-violet-bg', fg: 'text-tone-violet-fg', solid: 'bg-tone-violet-fg', ring: 'ring-tone-violet-fg' },
	sky: { bg: 'bg-tone-sky-bg', fg: 'text-tone-sky-fg', solid: 'bg-tone-sky-fg', ring: 'ring-tone-sky-fg' },
	lime: { bg: 'bg-tone-lime-bg', fg: 'text-tone-lime-fg', solid: 'bg-tone-lime-fg', ring: 'ring-tone-lime-fg' },
	teal: { bg: 'bg-tone-teal-bg', fg: 'text-tone-teal-fg', solid: 'bg-tone-teal-fg', ring: 'ring-tone-teal-fg' },
	pink: { bg: 'bg-tone-pink-bg', fg: 'text-tone-pink-fg', solid: 'bg-tone-pink-fg', ring: 'ring-tone-pink-fg' },
	slate: { bg: 'bg-tone-slate-bg', fg: 'text-tone-slate-fg', solid: 'bg-tone-slate-fg', ring: 'ring-tone-slate-fg' },
}

export const TONE_NAMES = {
	gold: 'Gold',
	coral: 'Coral',
	violet: 'Violet',
	sky: 'Sky',
	lime: 'Lime',
	teal: 'Teal',
	pink: 'Pink',
	slate: 'Slate',
}
