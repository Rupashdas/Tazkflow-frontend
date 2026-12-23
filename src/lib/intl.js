/**
 * Dates the way the person wants them: in their own timezone, in English
 * (the app's only language for now). Pass auth.user.preferences.
 */
export function formatDate(value, preferences) {
	return new Intl.DateTimeFormat('en', {
		dateStyle: 'medium',
		timeZone: preferences?.timezone || undefined,
	}).format(new Date(value))
}

/** A calendar day ("2026-12-22") is the same day everywhere, so no timezone may shift it. */
export function formatDay(value, { withYear = false } = {}) {
	const thisYear = value.slice(0, 4) === String(new Date().getFullYear())
	return new Intl.DateTimeFormat('en', {
		day: 'numeric',
		month: 'short',
		year: thisYear && !withYear ? undefined : 'numeric',
		timeZone: 'UTC',
	}).format(new Date(value))
}
