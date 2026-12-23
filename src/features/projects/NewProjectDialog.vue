<script setup>
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { projectsCopy } from './copy'

const copy = projectsCopy.create
const open = defineModel('open', { type: Boolean, default: false })

const router = useRouter()
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()

const form = reactive({ name: '', description: '', color: 'sky' })
const errors = ref({})
const formError = ref('')
const saving = ref(false)

watch(open, (isOpen) => {
	if (!isOpen) return
	Object.assign(form, { name: '', description: '', color: 'sky' })
	errors.value = {}
	formError.value = ''
})

async function create() {
	saving.value = true
	errors.value = {}
	formError.value = ''
	try {
		const { data } = await api.post('/api/projects', { ...form, name: form.name.trim() })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
		open.value = false
		await router.push(`/${workspace.slug}/projects/${data.data.id}`)
	} catch (error) {
		if (endsSession(error)) return
		errors.value = fieldErrors(error)
		if (!errors.value.name && !errors.value.description) formError.value = errorMessage(error, copy.failed)
	} finally {
		saving.value = false
	}
}
</script>

<template>
	<Dialog v-model:open="open" :title="copy.title" :description="copy.description" :close-label="copy.close" width="w-[560px]">
		<form class="mt-6 flex flex-col gap-5" @submit.prevent="create">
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
