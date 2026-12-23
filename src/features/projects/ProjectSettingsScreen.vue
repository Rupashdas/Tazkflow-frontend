<script setup>
import { computed, reactive, ref } from 'vue'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import SelectField from '@/ui/SelectField.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { optionsOf, PRIORITIES, STATUSES } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.settings
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()

const locked = computed(() => props.project.archived_at !== null)

const FIELDS = ['name', 'description', 'status', 'priority', 'color', 'start_date', 'end_date']
// The four that have a place to show a message of their own.
const SHOWN = ['name', 'description', 'start_date', 'end_date']
// Trimmed before it is compared and before it is sent, so the field and the
// header do not end up showing different things after a save.
const TRIMMED = ['name', 'description']
const typed = (field) => (TRIMMED.includes(field) ? form[field].trim() : form[field])

// What the form started from. The diff below is measured against this, not
// against the live project: if someone else changes a field this person never
// touched, it has to stay out of the PATCH, not be reverted to a stale copy.
const baseline = reactive({})
const form = reactive({})
function load(project) {
	for (const field of FIELDS) {
		baseline[field] = project[field] ?? ''
		form[field] = baseline[field]
	}
}
load(props.project)

const errors = ref({})
const saving = ref(false)

// Only what this person actually changed; PATCH leaves the rest alone.
const changed = computed(() => Object.fromEntries(FIELDS.filter((field) => typed(field) !== baseline[field]).map((field) => [field, typed(field)])))
const dirty = computed(() => Object.keys(changed.value).length > 0)

/** The answer to every change here is the whole project. */
function remember(updated) {
	queryClient.setQueryData(['workspace', workspace.slug, 'projects', updated.id], updated)
	queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
}

async function save() {
	if (!dirty.value) return
	saving.value = true
	errors.value = {}
	try {
		const { data } = await api.patch(`/api/projects/${props.project.id}`, changed.value)
		load(data.data)
		remember(data.data)
		toast(copy.saved)
	} catch (error) {
		if (endsSession(error)) return
		errors.value = fieldErrors(error)
		// Said out loud unless a field is showing it, or a refused save looks
		// like it simply did nothing.
		if (!SHOWN.some((field) => errors.value[field])) toast(errorMessage(error, copy.failed), 'error')
		// Not a field complaint means their access or the archived flag moved
		// under them: refetch, so the tab and form stop offering what is refused.
		if (Object.keys(errors.value).length === 0) queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', props.project.id] })
	} finally {
		saving.value = false
	}
}
</script>

<template>
	<div class="max-w-[720px]">
		<p v-if="!project.me.can_manage" class="rounded-card border border-border bg-surface p-7 text-secondary shadow-card" role="status">{{ copy.noAccess }}</p>

		<template v-else>
			<form v-if="!locked" class="flex flex-col gap-5 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5" @submit.prevent="save">
				<TextField v-model="form.name" :label="copy.name" autocomplete="off" :error="errors.name" />
				<TextArea v-model="form.description" :label="copy.about" :rows="5" :error="errors.description" />
				<div class="grid grid-cols-2 gap-5 max-md:grid-cols-1">
					<div>
						<p class="mb-2 text-[14px] font-bold text-text">{{ copy.status }}</p>
						<SelectField v-model="form.status" :options="optionsOf(STATUSES)" :aria-label="copy.status" class="w-full" />
					</div>
					<div>
						<p class="mb-2 text-[14px] font-bold text-text">{{ copy.priority }}</p>
						<SelectField v-model="form.priority" :options="optionsOf(PRIORITIES)" :aria-label="copy.priority" class="w-full" />
					</div>
					<TextField v-model="form.start_date" type="date" :label="copy.starts" :error="errors.start_date" />
					<TextField v-model="form.end_date" type="date" :label="copy.ends" :error="errors.end_date" />
				</div>
				<TonePicker v-model="form.color" :label="copy.color" />
				<div class="flex justify-end">
					<Button type="submit" :loading="saving" :disabled="!dirty || form.name.trim() === ''">{{ copy.save }}</Button>
				</div>
			</form>
		</template>
	</div>
</template>
