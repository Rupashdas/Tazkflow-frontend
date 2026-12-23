<script setup>
import Button from './Button.vue'
import Dialog from './Dialog.vue'

/** "Are you sure?" — what will happen, a way back, and the red button that does it. */
const open = defineModel('open', { type: Boolean, default: false })

defineProps({
	title: { type: String, required: true },
	body: { type: String, default: '' },
	confirmLabel: { type: String, required: true },
	cancelLabel: { type: String, required: true },
	closeLabel: { type: String, required: true },
	loading: { type: Boolean, default: false },
	error: { type: String, default: '' },
	returnFocus: { type: Function, default: null }, // see Dialog
	// Most things worth confirming are destructive, but not all of them:
	// handing someone control is weighty without being a warning.
	confirmVariant: { type: String, default: 'danger' },
})

defineEmits(['confirm'])
</script>

<template>
	<Dialog v-model:open="open" :title="title" :close-label="closeLabel" :return-focus="returnFocus">
		<p class="mt-2 text-secondary">{{ body }}</p>

		<p v-if="error" class="mt-5 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">
			{{ error }}
		</p>

		<div class="mt-7 flex justify-end gap-3">
			<Button variant="secondary" :disabled="loading" @click="open = false">{{ cancelLabel }}</Button>
			<Button :variant="confirmVariant" :loading="loading" @click="$emit('confirm')">{{ confirmLabel }}</Button>
		</div>
	</Dialog>
</template>
