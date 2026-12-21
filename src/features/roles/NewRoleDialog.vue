<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { slugify } from '@/features/workspaces/slug'
import { rolesCopy } from './copy'

const copy = rolesCopy.create
const open = defineModel('open', { type: Boolean, default: false })

const router = useRouter()
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()

const label = ref('')
const error = ref('')
const saving = ref(false)

watch(open, (isOpen) => {
	if (!isOpen) return
	label.value = ''
	error.value = ''
})

async function create() {
	saving.value = true
	error.value = ''

	// The key never shows; a name in another script still needs a valid one.
	const name = slugify(label.value, 50) || `role-${Date.now().toString(36)}`

	try {
		const { data } = await api.post('/api/roles', { name, label: label.value.trim(), capabilities: [] })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'roles'], exact: true })
		open.value = false
		toast(fill(copy.created, { label: data.data.label }))
		await router.push(`/${workspace.slug}/settings/roles/${data.data.id}`)
	} catch (e) {
		if (endsSession(e)) return
		const errors = fieldErrors(e)
		// "name" is the hidden key made from the label, so its error belongs to the label.
		error.value = errors.label ?? (errors.name ? copy.nameTaken : errorMessage(e, copy.failed))
	} finally {
		saving.value = false
	}
}
</script>

<template>
	<Dialog v-model:open="open" :title="copy.title" :description="copy.description" :close-label="copy.close">
		<form class="mt-6" @submit.prevent="create">
			<TextField v-model="label" :label="copy.name" :hint="copy.nameHint" autocomplete="off" :error="error" />
			<div class="mt-7 flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="saving" :disabled="label.trim() === ''">{{ copy.submit }}</Button>
			</div>
		</form>
	</Dialog>
</template>
