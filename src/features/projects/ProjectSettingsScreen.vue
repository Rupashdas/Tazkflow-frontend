<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import SelectField from '@/ui/SelectField.vue'
import TextArea from '@/ui/TextArea.vue'
import TextField from '@/ui/TextField.vue'
import TonePicker from '@/ui/TonePicker.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { optionsOf, PRIORITIES, STATUSES } from './labels'
import { projectsCopy } from './copy'

const props = defineProps({ project: { type: Object, required: true } })
const copy = projectsCopy.settings
const queryClient = useQueryClient()
const workspace = useWorkspaceStore()
const router = useRouter()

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
	// Every attempt starts clean, so a complaint from the last one cannot linger
	// next to a field that has since been fixed.
	errors.value = {}
	// Checked here rather than by dimming the button, so an empty name says what
	// is wrong instead of leaving someone guessing why Save does nothing.
	if (form.name.trim() === '') {
		errors.value = { name: copy.nameRequired }
		return
	}
	saving.value = true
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

const archiving = ref(false)

async function toggleArchive() {
	const action = locked.value ? 'unarchive' : 'archive'
	archiving.value = true
	try {
		const { data } = await api.post(`/api/projects/${props.project.id}/${action}`)
		remember(data.data)
		toast(action === 'archive' ? copy.archived : copy.unarchived)
	} catch (error) {
		if (endsSession(error)) return
		toast(errorMessage(error, copy.dangerFailed), 'error')
		// Refused means this screen is behind: the project is gone, or this person
		// is no longer allowed to do it. Refetch, so it stops offering what is
		// refused — the same thing save() does with an error that names no field.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', props.project.id] })
	} finally {
		archiving.value = false
	}
}

const deleteOpen = ref(false)
const deleting = ref(false)
const deleteError = ref('')

// Back to the button that opened the dialog, or to the heading when that button
// is gone (they stopped being an owner meanwhile).
const dangerHeading = ref(null)
const returnFocus = () => document.querySelector('[data-delete-project]') || dangerHeading.value

async function remove() {
	deleting.value = true
	try {
		await api.delete(`/api/projects/${props.project.id}`)
	} catch (error) {
		deleting.value = false
		if (endsSession(error)) return
		// Esc, the X and the overlay close the dialog while this is in flight.
		// The message has nowhere to show then, so it is said out loud instead.
		const said = errorMessage(error, copy.dangerFailed)
		if (deleteOpen.value) deleteError.value = said
		else toast(said, 'error')
		// Same reason as above: a refusal means what is on screen is out of date.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects', props.project.id] })
		return
	}
	// Leave first: refreshing while still here would ask for a project that is gone.
	// Someone who has already gone elsewhere is left where they are.
	if (router.currentRoute.value.params.project === String(props.project.id)) await router.replace(`/${workspace.slug}/projects`)
	queryClient.removeQueries({ queryKey: ['workspace', workspace.slug, 'projects', props.project.id] })
	queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'projects'] })
	toast(copy.deleted)
}
</script>

<template>
	<div>
		<p v-if="!project.me.can_manage" class="panel flex flex-col rounded-card bg-surface p-7 text-secondary max-md:p-5" role="status">{{ copy.noAccess }}</p>

		<template v-else>
			<!-- No items-start: the two panels stretch to the same height. -->
			<form v-if="!locked" class="grid grid-cols-[1fr_440px] gap-4 max-xl:grid-cols-1" @submit.prevent="save">
				<section class="panel flex flex-col rounded-card bg-surface p-7 max-md:p-5">
					<h2 class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-muted">{{ copy.basics }}</h2>
					<div class="mt-4 flex flex-col gap-5">
						<TextField v-model="form.name" :label="copy.name" autocomplete="off" :error="errors.name" />
						<TextArea v-model="form.description" :label="copy.about" :rows="7" :error="errors.description" />
					</div>
					<div class="mt-auto flex pt-5">
						<Button type="submit" :loading="saving" :inactive="!dirty">{{ copy.save }}</Button>
					</div>
				</section>

				<section class="panel flex flex-col rounded-card bg-surface p-7 max-md:p-5">
					<h2 class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-muted">{{ copy.properties }}</h2>
					<div class="mt-4 flex flex-col gap-5">
						<div>
							<p class="mb-2 text-[14px] font-bold text-text">{{ copy.status }}</p>
							<SelectField v-model="form.status" :options="optionsOf(STATUSES)" :aria-label="copy.status" class="w-full" />
						</div>
						<div>
							<p class="mb-2 text-[14px] font-bold text-text">{{ copy.priority }}</p>
							<SelectField v-model="form.priority" :options="optionsOf(PRIORITIES)" :aria-label="copy.priority" class="w-full" />
						</div>
						<div class="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
							<TextField v-model="form.start_date" type="date" :label="copy.starts" :error="errors.start_date" />
							<TextField v-model="form.end_date" type="date" :label="copy.ends" :error="errors.end_date" />
						</div>
						<TonePicker v-model="form.color" :label="copy.color" />
					</div>
				</section>
			</form>

			<section class="panel flex flex-col rounded-card bg-surface p-7 max-md:p-5" :class="locked ? '' : 'mt-4'">
				<h2 ref="dangerHeading" tabindex="-1" class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-danger-text outline-none">{{ copy.dangerTitle }}</h2>
				<div class="mt-4 divide-y divide-divider">
					<div class="flex items-center justify-between gap-6 py-4 first:pt-0 last:pb-0 max-md:flex-col max-md:items-start">
						<div>
							<p class="font-semibold text-text">{{ locked ? copy.unarchiveTitle : copy.archiveTitle }}</p>
							<p class="mt-1 text-[14px] text-muted">{{ locked ? copy.unarchiveBody : copy.archiveBody }}</p>
						</div>
						<Button variant="secondary" :loading="archiving" :disabled="saving" @click="toggleArchive">{{ locked ? copy.unarchive : copy.archive }}</Button>
					</div>
					<div v-if="project.me.role === 'owner'" class="flex items-center justify-between gap-6 py-4 first:pt-0 last:pb-0 max-md:flex-col max-md:items-start">
						<div>
							<p class="font-semibold text-text">{{ copy.deleteTitle }}</p>
							<p class="mt-1 text-[14px] text-muted">{{ copy.deleteBody }}</p>
						</div>
						<Button variant="danger" data-delete-project :disabled="saving || archiving" @click="deleteError = ''; deleteOpen = true">{{ copy.delete }}</Button>
					</div>
				</div>
			</section>

			<ConfirmDialog
				v-model:open="deleteOpen"
				:title="fill(copy.deleteConfirm, { name: project.name })"
				:body="copy.deleteBody"
				:confirm-label="copy.delete"
				:cancel-label="copy.cancel"
				:close-label="copy.close"
				:loading="deleting"
				:error="deleteError"
				:return-focus="returnFocus"
				@confirm="remove"
			/>
		</template>
	</div>
</template>
