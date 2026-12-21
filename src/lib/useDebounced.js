import { onScopeDispose, ref, watch } from 'vue'

/**
 * Follows a ref, but only once it stops changing for a moment: a search asks
 * the API when typing pauses, not on every keystroke.
 *
 * Returns { settled, now }. settled is the value after the pause; now(value)
 * sets it at once, for a button that should not wait (Clear).
 */
export function useDebounced(source, delay = 250) {
	const settled = ref(source.value)
	let timer = null

	watch(source, (value) => {
		clearTimeout(timer)
		timer = setTimeout(() => {
			settled.value = value
		}, delay)
	})

	function now(value) {
		clearTimeout(timer)
		settled.value = value
	}

	onScopeDispose(() => clearTimeout(timer))

	return { settled, now }
}
