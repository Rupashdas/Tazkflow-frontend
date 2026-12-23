<script setup>
import { reactive, watch } from 'vue'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { projectsCopy } from './copy'
import { DEFAULT_PROJECT_COLOR, useCreateProject } from './useCreateProject'

const copy = projectsCopy.create
const open = defineModel('open', { type: Boolean, default: false })

const form = reactive({ name: '', description: '', color: DEFAULT_PROJECT_COLOR })
const { saving, errors, formError, create, reset } = useCreateProject({
	failed: copy.failed,
	madeNotOpened: copy.madeNotOpened,
})

watch(open, (isOpen) => {
	if (!isOpen) return
	Object.assign(form, { name: '', description: '', color: DEFAULT_PROJECT_COLOR })
	reset()
})

// The dialog closes only once the project's page is open, so a message about it stays readable.
async function submit() {
	if (await create(form)) open.value = false
}
</script>

<template>
	<Dialog v-model:open="open" :title="copy.title" :description="copy.description" :close-label="copy.close" width="w-[560px]">
		<form class="mt-6 flex flex-col gap-5" @submit.prevent="submit">
			<p v-if="formError" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ formError }}</p>
			<TextField v-model="form.name" :label="copy.name" autocomplete="off" :error="errors.name" />
			<TextArea v-model="form.description" :label="copy.about" :hint="copy.aboutHint" :error="errors.description" />
			<TonePicker v-model="form.color" :label="copy.color" />
			<div class="flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="saving" :disabled="form.name.trim() === ''">{{ copy.submit }}</Button>
			</div>
		</form>
	</Dialog>
</template>
