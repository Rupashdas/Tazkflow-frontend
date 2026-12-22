<script setup>
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { forgetWorkspace } from '@/features/workspaces/forget'
import DangerDialog from './DangerDialog.vue'
import { generalCopy } from './copy'

const copy = generalCopy.remove
const open = defineModel('open', { type: Boolean, default: false })
const props = defineProps({
	workspace: { type: Object, required: true },
})

const router = useRouter()
const deleting = ref(false)
const error = ref('')

watch(open, (isOpen) => {
	if (isOpen) error.value = ''
})

async function destroy() {
	const { name, slug } = props.workspace
	deleting.value = true
	error.value = ''

	try {
		// The API wants the slug typed back as well: one stray request cannot wipe a team's work.
		await api.delete('/api/workspace', { data: { confirm: slug } })
	} catch (e) {
		deleting.value = false
		if (!endsSession(e)) error.value = fieldErrors(e).confirm ?? errorMessage(e, copy.failed)
		return
	}

	forgetWorkspace(slug)
	toast(fill(copy.done, { name }))
	// The landing page opens another workspace, or the join-or-create page when none is left.
	await router.replace('/')
}
</script>

<template>
	<DangerDialog
		v-model:open="open"
		:title="fill(copy.title, { name: workspace.name })"
		:body="copy.body"
		:confirm-text="workspace.slug"
		:type-label="fill(copy.confirmLabel, { slug: workspace.slug })"
		:confirm-label="copy.submit"
		:cancel-label="copy.cancel"
		:close-label="copy.close"
		:loading="deleting"
		:error="error"
		@confirm="destroy"
	/>
</template>
