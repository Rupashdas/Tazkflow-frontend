/**
 * The URL-safe shape the API accepts for slugs: lower-case Latin letters,
 * digits and single dashes. While someone types, only the characters are
 * cleaned; the ends are left alone, so a dash typed at the end survives
 * until the next letter.
 */
export function slugChars(value, max = 60) {
	return value
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.slice(0, max)
}

/** No leading or trailing dash: the API rejects them. */
export function trimDashes(value) {
	return value.replace(/^-+|-+$/g, '')
}

/** The same shape the API accepts. Cut first, so the cut cannot leave a dash at the end. */
export function slugify(value, max = 60) {
	return trimDashes(slugChars(value, max))
}
