<script setup>
import { computed, ref, watch } from 'vue'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import TextField from '@/ui/TextField.vue'

/**
 * For what cannot be undone: the button stays off until the person types
 * confirmText (the workspace URL). Extra fields go in the slot; `ready`
 * says whether they are filled in.
 */
const open = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
	title: { type: String, required: true },
	body: { type: String, required: true },
	confirmText: { type: String, required: true },
	typeLabel: { type: String, required: true },
	confirmLabel: { type: String, required: true },
	cancelLabel: { type: String, required: true },
	closeLabel: { type: String, required: true },
	loading: { type: Boolean, default: false },
	error: { type: String, default: '' },
	ready: { type: Boolean, default: true },
})

defineEmits(['confirm'])

const typed = ref('')

watch(open, (isOpen) => {
	if (isOpen) typed.value = ''
})

const confirmed = computed(() => props.ready && typed.value.trim() === props.confirmText)
</script>

<template>
	<Dialog v-model:open="open" :title="title" :description="body" :close-label="closeLabel">
		<form class="mt-6 flex flex-col gap-[22px]" @submit.prevent="confirmed && $emit('confirm')">
			<slot />

			<TextField v-model="typed" :label="typeLabel" autocomplete="off" />

			<p v-if="error" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ error }}</p>

			<div class="flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ cancelLabel }}</Button>
				<Button type="submit" variant="danger" :loading="loading" :disabled="!confirmed">{{ confirmLabel }}</Button>
			</div>
		</form>
	</Dialog>
</template>
