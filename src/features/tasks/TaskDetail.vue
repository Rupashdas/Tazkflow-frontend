<script setup>
import { computed, nextTick, ref, useId, watch } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import SelectField from '@/ui/SelectField.vue'
import { formatDate } from '@/lib/intl'
import { fill } from '@/lib/fill'
import { useAuthStore } from '@/stores/useAuthStore'
import { optionsOf, PRIORITIES } from '@/features/projects/labels'
import { useProject } from '@/features/projects/queries'
import AssigneePicker from './AssigneePicker.vue'
import { useTask } from './queries'
import { useTaskActions } from './useTaskActions'
import { tasksCopy } from './copy'

/** One task, the same in the side panel and on its own page. Every field saves by itself. */
const props = defineProps({ taskId: { type: Number, required: true } })
const copy = tasksCopy.detail
const auth = useAuthStore()
const dueId = useId()

const { data: task, isPending, isError, error, refetch } = useTask(computed(() => props.taskId))
const { data: project, isError: projectFailed } = useProject(computed(() => task.value?.project_id))
const { move, remove, update } = useTaskActions()

const emit = defineEmits(['gone'])
const confirmOpen = ref(false)
const deleting = ref(false)

async function confirmDelete() {
	deleting.value = true
	const gone = await remove(task.value)
	deleting.value = false
	if (!gone) return
	confirmOpen.value = false
	emit('gone')
}

const missing = computed(() => error.value?.response?.status === 404)
// The project says who may edit and what the columns are, and it can only be asked
// for once the task has named it. Waiting for it too keeps the fields from showing
// as read-only for a moment and then changing under the person.
const loading = computed(() => isPending.value || (Boolean(task.value) && !project.value && !projectFailed.value))
const editable = computed(() => project.value?.me.can_contribute ?? false)
const columnOptions = computed(() => (project.value?.columns ?? []).map((column) => ({ value: String(column.id), label: column.name })))

const title = ref('')
const titleField = ref(null)

// The field is as tall as its text, so a long title is never cut.
function fit() {
	const field = titleField.value
	if (!field) return
	field.style.height = 'auto'
	field.style.height = `${field.scrollHeight}px`
}
watch(
	() => task.value?.title,
	async (value) => {
		if (value === undefined) return
		title.value = value
		await nextTick()
		fit()
	},
	{ immediate: true },
)
// On the task's own page the project arrives after the task, so the field is born
// read-only and the watcher above has already run by the time the box exists.
watch(titleField, () => fit())

/**
 * The box keeps whatever was picked, and a refused change leaves the task as it was —
 * the same object, so nothing redraws the box and the refused date would sit there
 * looking saved. It is put back on the element itself: going through a ref would not
 * do, because Vue coalesces the two writes and then patches nothing.
 */
async function saveDue(field) {
	if (!(await update(task.value, { due_date: field.value || null }))) field.value = task.value.due_date ?? ''
}

async function saveTitle() {
	const value = title.value.trim()
	if (value === '' || value === task.value.title) {
		title.value = task.value.title
		return
	}
	if (!(await update(task.value, { title: value }))) title.value = task.value.title
}
</script>

<template>
	<div v-if="loading" class="space-y-4">
		<div class="h-9 w-3/4 animate-pulse rounded-control bg-surface-subtle" />
		<div class="h-[200px] animate-pulse rounded-card bg-surface-subtle" />
	</div>

	<div v-else-if="isError" role="alert">
		<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ missing ? copy.missingTitle : copy.errorTitle }}</h2>
		<p v-if="missing" class="mt-2 text-secondary">{{ copy.missingBody }}</p>
		<button v-else type="button" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
	</div>

	<div v-else>
		<textarea
			v-if="editable"
			ref="titleField"
			v-model="title"
			rows="1"
			maxlength="255"
			:aria-label="copy.titleLabel"
			class="-mx-2 w-[calc(100%+16px)] resize-none overflow-hidden rounded-nav bg-transparent px-2 py-1 text-[24px] leading-tight font-extrabold tracking-[-0.02em] text-text hover:bg-surface-subtle focus:bg-surface-subtle"
			@input="fit"
			@blur="saveTitle"
			@keydown.enter.prevent="$event.target.blur()"
		/>
		<h1 v-else class="text-[24px] leading-tight font-extrabold tracking-[-0.02em] break-words text-text">{{ task.title }}</h1>

		<dl class="mt-5 grid grid-cols-[120px_1fr] items-center gap-x-4 gap-y-2.5 text-[15px]">
			<dt class="text-muted">{{ copy.column }}</dt>
			<dd>
				<SelectField
					:model-value="String(task.column_id)"
					:options="columnOptions"
					:aria-label="copy.column"
					:disabled="!editable"
					class="w-[220px]"
					@update:model-value="(id) => move(task, Number(id))"
				/>
			</dd>
			<dt class="text-muted">{{ copy.assignees }}</dt>
			<dd>
				<AssigneePicker :task="task" :people="project?.members ?? []" :disabled="!editable" @change="(ids) => update(task, { assignee_ids: ids })" />
			</dd>
			<dt class="text-muted"><label :for="dueId">{{ copy.due }}</label></dt>
			<dd>
				<!-- "change", not "input": typing a year would otherwise save 0002 on the way to 2026. -->
				<input
					:id="dueId"
					type="date"
					:value="task.due_date ?? ''"
					:disabled="!editable"
					class="h-11 w-[220px] rounded-control border border-border-strong bg-surface px-4 text-[16px] text-text disabled:opacity-60"
					:class="task.overdue ? '!text-danger-text' : ''"
					@change="saveDue($event.target)"
				/>
			</dd>
			<dt class="text-muted">{{ copy.priority }}</dt>
			<dd>
				<SelectField
					:model-value="task.priority"
					:options="optionsOf(PRIORITIES)"
					:aria-label="copy.priority"
					:disabled="!editable"
					class="w-[220px]"
					@update:model-value="(priority) => update(task, { priority })"
				/>
			</dd>
		</dl>

		<p class="mt-8 border-t border-divider pt-4 text-[13px] text-muted">
			{{ fill(copy.created, { name: task.created_by?.name ?? copy.someone, date: formatDate(task.created_at, auth.user.preferences) }) }}
		</p>

		<button
			v-if="editable"
			type="button"
			class="mt-3 -ml-2 inline-flex h-10 items-center gap-2 rounded-nav px-2 text-[14px] font-bold text-danger-text hover:bg-danger-soft"
			@click="confirmOpen = true"
		>
			<Trash2 class="size-4" aria-hidden="true" />
			{{ copy.delete }}
		</button>
		<ConfirmDialog
			v-model:open="confirmOpen"
			:title="copy.deleteTitle"
			:body="fill(copy.deleteBody, { title: task.title })"
			:confirm-label="copy.delete"
			:cancel-label="copy.cancel"
			:close-label="copy.cancel"
			:loading="deleting"
			@confirm="confirmDelete"
		/>
	</div>
</template>
