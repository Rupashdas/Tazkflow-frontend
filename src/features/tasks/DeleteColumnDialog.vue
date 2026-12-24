<script setup>
import { computed, ref, watch } from 'vue'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import Dialog from '@/ui/Dialog.vue'
import SelectField from '@/ui/SelectField.vue'
import { fill } from '@/lib/fill'
import { useColumnActions } from './useColumnActions'
import { tasksCopy } from './copy'

/** An empty column asks once; one with tasks also asks where they go. */
const props = defineProps({
	project: { type: Object, required: true },
	column: { type: Object, required: true },
	count: { type: Number, required: true },
})
const open = defineModel('open', { type: Boolean, default: false })
const copy = tasksCopy.column
const { remove } = useColumnActions(() => props.project)

const others = computed(() => props.project.columns.filter((column) => column.id !== props.column.id).map((column) => ({ value: String(column.id), label: column.name })))
const target = ref('')
const error = ref('')
const deleting = ref(false)
// How many tasks there were when asked. Following `count` live would swap one dialog
// for the other as the tasks move away, while the delete is still being answered.
const asked = ref(0)
const returnFocus = () => document.querySelector(`[data-column-menu="${props.column.id}"]`)

watch(open, (isOpen) => {
	if (!isOpen) return
	asked.value = props.count
	target.value = others.value[0]?.value ?? ''
	error.value = ''
})

async function confirm() {
	deleting.value = true
	// Always a destination, even when the column looks empty: the count comes from the
	// board, which stops at a ceiling, so "empty" can be wrong — and this dialog has no
	// picker to fall back on if the server disagrees.
	error.value = await remove(props.column, Number(target.value) || null)
	deleting.value = false
	if (error.value) return
	open.value = false
	// The column and its menu button are gone, so focus goes to the page, as after deleting a task.
	setTimeout(() => document.getElementById('main')?.focus({ preventScroll: true }))
}
</script>

<template>
	<ConfirmDialog
		v-if="asked === 0"
		v-model:open="open"
		:title="fill(copy.deleteTitle, { name: column.name })"
		:body="copy.deleteEmpty"
		:confirm-label="copy.delete"
		:cancel-label="copy.cancel"
		:close-label="copy.cancel"
		:loading="deleting"
		:error="error"
		:return-focus="returnFocus"
		@confirm="confirm"
	/>
	<Dialog
		v-else
		v-model:open="open"
		:title="fill(copy.deleteTitle, { name: column.name })"
		:description="asked === 1 ? copy.deleteOne : fill(copy.deleteFull, { count: asked })"
		:close-label="copy.cancel"
		:return-focus="returnFocus"
	>
		<form class="mt-6" @submit.prevent="confirm">
			<p class="mb-2 text-[14px] font-bold text-text">{{ copy.moveTo }}</p>
			<SelectField v-model="target" :options="others" :aria-label="copy.moveTo" class="w-full" />
			<p v-if="error" class="mt-4 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ error }}</p>
			<div class="mt-7 flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" variant="danger" :loading="deleting">{{ copy.delete }}</Button>
			</div>
		</form>
	</Dialog>
</template>
