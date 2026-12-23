<script setup>
/** The app's only button. Height, radius and weight come from the tokens. */
defineProps({
	variant: { type: String, default: 'primary' }, // 'primary' | 'secondary' | 'ghost' | 'danger'
	loading: { type: Boolean, default: false },
	// Nothing for it to do yet, but it still has to be reachable: see below.
	inactive: { type: Boolean, default: false },
	disabled: { type: Boolean, default: false },
	type: { type: String, default: 'button' }, // 'button' | 'submit'
	block: { type: Boolean, default: false },
})

// A busy or idle button is not `disabled`. Disabled drops the keyboard focus
// that is on it, and takes it out of the tab order, so someone who never uses a
// mouse cannot reach it, read it, or find out why it is dim. It stays focusable,
// says `aria-disabled`, and ignores presses instead. A form does not submit
// either, because Enter in a field presses its submit button.
function ignorePress(event, passive) {
	if (!passive) return
	event.preventDefault()
	event.stopImmediatePropagation()
}
</script>

<template>
	<button
		:type="type"
		:disabled="disabled"
		:aria-disabled="loading || inactive ? 'true' : undefined"
		class="inline-flex h-11 items-center justify-center gap-2 rounded-control px-5 text-[15px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
		:class="[
			block ? 'w-full' : '',
			variant === 'primary' ? 'bg-accent text-accent-contrast hover:brightness-110' : '',
			variant === 'secondary'
				? 'border border-border-strong bg-surface text-text hover:bg-surface-subtle'
				: '',
			variant === 'ghost' ? 'text-secondary hover:bg-surface-subtle hover:text-text' : '',
			variant === 'danger' ? 'bg-danger text-accent-contrast hover:brightness-110' : '',
		]"
		@click.capture="ignorePress($event, loading || inactive)"
	>
		<span
			v-if="loading"
			class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
			aria-hidden="true"
		/>
		<slot />
	</button>
</template>
