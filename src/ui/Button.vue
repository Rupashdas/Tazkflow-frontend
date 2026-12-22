<script setup>
/** The app's only button. Height, radius and weight come from the tokens. */
defineProps({
	variant: { type: String, default: 'primary' }, // 'primary' | 'secondary' | 'ghost' | 'danger'
	loading: { type: Boolean, default: false },
	disabled: { type: Boolean, default: false },
	type: { type: String, default: 'button' }, // 'button' | 'submit'
	block: { type: Boolean, default: false },
})

// While loading the button is not `disabled`: that would drop the keyboard focus
// that is on it. It stays focused and ignores presses instead. A form does not
// submit either, because Enter in a field presses its submit button.
function ignoreWhileLoading(event, loading) {
	if (!loading) return
	event.preventDefault()
	event.stopImmediatePropagation()
}
</script>

<template>
	<button
		:type="type"
		:disabled="disabled"
		:aria-disabled="loading ? 'true' : undefined"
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
		@click.capture="ignoreWhileLoading($event, loading)"
	>
		<span
			v-if="loading"
			class="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
			aria-hidden="true"
		/>
		<slot />
	</button>
</template>
