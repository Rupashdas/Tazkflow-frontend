<script setup>
import { nextTick, ref } from 'vue'
import { Plus } from 'lucide-vue-next'
import { fill } from '@/lib/fill'
import { useTaskActions } from './useTaskActions'
import { tasksCopy } from './copy'

/** "Add a task" at the foot of a column. Enter adds and keeps the field open for the next one. */
const props = defineProps({
	project: { type: Object, required: true },
	column: { type: Object, required: true },
})
const copy = tasksCopy.add
const { create } = useTaskActions()

const open = ref(false)
const title = ref('')
const saving = ref(false)
const input = ref(null)
const trigger = ref(null)

async function show() {
	open.value = true
	await nextTick()
	input.value.focus()
}

// An empty title just does nothing, said by the field staying open and empty
// rather than by a dimmed button: a disabled control cannot be reached to ask why.
async function add(event) {
	// Mid-composition Enter picks a candidate from the IME, it does not finish a title.
	if (event?.isComposing) return

	const value = title.value.trim()
	if (!value || saving.value) return

	// Emptied before the wait, not after it: adding answers only once the board has been
	// fetched again, and until then anything typed would land behind the title just sent
	// and then be wiped by the answer. On failure the text comes back, so nothing is lost.
	saving.value = true
	title.value = ''
	if (!(await create(props.project, { title: value, column_id: props.column.id }))) title.value = value
	saving.value = false
	input.value?.focus()
}

/** Esc closes the field, so the focus has to be handed back to the button that opened it. */
async function cancel() {
	title.value = ''
	open.value = false
	await nextTick()
	trigger.value?.focus()
}

function close() {
	if (title.value.trim() === '') open.value = false
}
</script>

<template>
	<div>
		<input
			v-if="open"
			ref="input"
			v-model="title"
			maxlength="255"
			:aria-label="fill(copy.label, { column: column.name })"
			:aria-busy="saving"
			:placeholder="copy.placeholder"
			class="h-11 w-full rounded-control border border-border-strong bg-surface px-3.5 text-[15px] text-text placeholder:text-muted"
			@keydown.enter.prevent="add"
			@keydown.esc="cancel"
			@blur="close"
		/>
		<button
			v-else
			ref="trigger"
			type="button"
			:aria-label="fill(copy.label, { column: column.name })"
			class="flex h-10 w-full items-center gap-2 rounded-nav px-3.5 text-[14px] font-bold text-secondary hover:bg-border/60 hover:text-text"
			@click="show"
		>
			<Plus class="size-4" aria-hidden="true" />
			{{ copy.open }}
		</button>
	</div>
</template>
