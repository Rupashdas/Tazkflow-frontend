/**
 * Settings and account pages. Anchored to the second path segment, so a
 * project's own /projects/7/settings does not count.
 */
export function isSettingsPath(path) {
	return /^\/[^/]+\/(account|settings)(\/|$)/.test(path)
}
