<script setup>
import { computed, reactive, watch } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import { useGrantableRoles } from '@/features/roles/useGrantableRoles'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useInviteForm } from './useInviteForm'
import InviteRows from './InviteRows.vue'
import { membersCopy } from './copy'

const copy = membersCopy.inviteDialog
const rowsCopy = membersCopy.inviteRows
const open = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['sent'])
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()

// Only roles the API will let this person invite with.
const { grantableRoles } = useGrantableRoles()
const form = reactive(useInviteForm(grantableRoles))

const roleOptions = computed(() =>
	grantableRoles.value.map((role) => ({ value: String(role.id), label: role.label, hint: rowsCopy.roleHints[role.name] })),
)

const submitLabel = computed(() =>
	form.filled.length === 1 ? rowsCopy.submitOne : fill(rowsCopy.submit, { count: form.filled.length }),
)

// Each opening starts with two empty rows.
watch(open, (isOpen) => {
	if (isOpen) form.reset()
})

async function send() {
	const count = form.filled.length
	const allSent = await form.send()

	// Some rows may have gone out even when others failed, so refresh either way.
	queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'invitations'] })
	if (!allSent) return

	open.value = false
	toast(count === 1 ? copy.sentOne : fill(copy.sentMany, { count }))
	emit('sent')
}
</script>

<template>
	<Dialog v-model:open="open" :title="copy.title" :description="copy.description" :close-label="copy.close" width="w-[640px]">
		<p v-if="form.formError" class="mt-5 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">
			{{ form.formError }}
		</p>

		<!-- A form, so Enter in an address sends. novalidate: the rows show their own errors. -->
		<form novalidate @submit.prevent="send">
			<div class="mt-6">
				<InviteRows :form="form" :role-options="roleOptions" />
			</div>

			<div class="mt-7 flex justify-end gap-3 border-t border-divider pt-6">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="form.sending" :disabled="form.filled.length === 0">{{ submitLabel }}</Button>
			</div>
		</form>
	</Dialog>
</template>
