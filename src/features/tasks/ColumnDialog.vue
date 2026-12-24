<script setup>
import { reactive, ref, watch } from 'vue'
import Button from '@/ui/Button.vue'
import Dialog from '@/ui/Dialog.vue'
import SelectField from '@/ui/SelectField.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { useColumnActions } from './useColumnActions'
import { tasksCopy } from './copy'

/** Adds a column, or edits the one it is given. */
const props = defineProps({
	project: { type: Object, required: true },
	column: { type: Object, default: null },
})
const open = defineModel('open', { type: Boolean, default: false })
const copy = tasksCopy.column
const { save } = useColumnActions(() => props.project)

const form = reactive({ name: '', color: 'slate', category: 'active' })
const errors = ref({})
const saving = ref(false)
const categories = Object.entries(copy.categories).map(([value, text]) => ({ value, ...text }))

// Editing is opened from a menu item, which is gone by now, so focus goes to the menu's button.
const returnFocus = () => (props.column ? document.querySelector(`[data-column-menu="${props.column.id}"]`) : null)

watch(open, (isOpen) => {
	if (!isOpen) return
	const { name = '', color = 'slate', category = 'active' } = props.column ?? {}
	Object.assign(form, { name, color, category })
	errors.value = {}
})

async function submit() {
	// Checked here rather than by dimming Save: a disabled button drops out of
	// the tab order, so someone on the keyboard cannot reach it to find out why
	// it does nothing. The field says what is wrong instead.
	if (form.name.trim() === '') {
		errors.value = { name: copy.nameRequired }
		return
	}
	saving.value = true
	errors.value = await save(props.column, { ...form, name: form.name.trim() })
	saving.value = false
	if (Object.keys(errors.value).length === 0) open.value = false
}
</script>

<template>
	<Dialog v-model:open="open" :title="column ? copy.editTitle : copy.addTitle" :close-label="copy.cancel" :return-focus="returnFocus">
		<form class="mt-6 flex flex-col gap-5" @submit.prevent="submit">
			<p v-if="errors.form" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">{{ errors.form }}</p>
			<TextField v-model="form.name" :label="copy.name" autocomplete="off" maxlength="50" :error="errors.name" />
			<div>
				<p class="mb-2 text-[14px] font-bold text-text">{{ copy.category }}</p>
				<SelectField v-model="form.category" :options="categories" :aria-label="copy.category" class="w-full" />
			</div>
			<TonePicker v-model="form.color" :label="copy.color" />
			<div class="flex justify-end gap-3">
				<Button variant="secondary" @click="open = false">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="saving">{{ column ? copy.save : copy.add }}</Button>
			</div>
		</form>
	</Dialog>
</template>
