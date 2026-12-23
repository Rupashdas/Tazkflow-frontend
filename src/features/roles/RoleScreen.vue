<script setup>
import { roleTone } from './tone'
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import { ArrowLeft } from 'lucide-vue-next'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useGrantableRoles } from './useGrantableRoles'
import { useCapabilities, useRole } from './queries'
import { rolesCopy } from './copy'

const copy = rolesCopy.role
const route = useRoute()
const workspace = useWorkspaceStore()

const id = computed(() => route.params.role)
const { data: role, isPending, isError, error, refetch } = useRole(id)
const { data: modules, isError: modulesFailed, refetch: retryModules } = useCapabilities()
const tone = computed(() => roleTone(role.value))

const members = computed(() =>
	role.value?.members_count === 1 ? copy.oneMember : fill(copy.members, { count: role.value?.members_count ?? 0 }),
)

const queryClient = useQueryClient()
const { can } = useCan()
const { grantable } = useGrantableRoles()

/** Whether this person may edit this role at all. */
const editable = computed(() => Boolean(role.value) && can('roles.manage') && grantable(role.value))

const label = ref('')
const labelError = ref('')
const savingLabel = ref(false)

watch(
	() => role.value?.label,
	(value) => {
		if (value !== undefined) label.value = value
	},
	{ immediate: true },
)

/** PATCH /roles/{id} answers with the whole role. The route param is a string, so the cache key uses one too. */
function remember(updated) {
	queryClient.setQueryData(['workspace', workspace.slug, 'roles', String(updated.id)], updated)
	queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'roles'], exact: true })
}

async function saveLabel() {
	// The button is dimmed then, but it stays in the tab order and Enter in the
	// field still submits, so the no-op is refused here rather than by disabling.
	if (label.value.trim() === role.value.label) return
	savingLabel.value = true
	labelError.value = ''
	try {
		const { data } = await api.patch(`/api/roles/${role.value.id}`, { label: label.value.trim() })
		remember(data.data)
		// Other screens carry a copy of the label: member rows, invitations, the switcher and General.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'members'] })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'invitations'] })
		queryClient.invalidateQueries({ queryKey: ['workspaces'] })
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug], exact: true })
		toast(fill(copy.renamed, { label: data.data.label }))
	} catch (e) {
		if (endsSession(e)) return
		labelError.value = fieldErrors(e).label ?? errorMessage(e, copy.saveFailed)
	} finally {
		savingLabel.value = false
	}
}

const selected = ref([])
const savingPermissions = ref(false)

// Start from the server's list whenever a (new) role arrives.
watch(
	() => role.value?.capabilities,
	(value) => {
		if (value) selected.value = [...value]
	},
	{ immediate: true },
)

const has = (name) => selected.value.includes(name)

const capabilitiesEditable = computed(() => editable.value && !role.value.is_admin)

const dirty = computed(() => {
	const saved = role.value?.capabilities ?? []
	return saved.length !== selected.value.length || saved.some((name) => !selected.value.includes(name))
})

// Save and Discard leave with the change; a keyboard user would drop to the
// top of the page. Put them back at the start of the permissions instead.
const permissionsHeading = ref(null)
function backToPermissions() {
	nextTick(() => permissionsHeading.value?.focus())
}

function discard() {
	selected.value = [...role.value.capabilities]
	backToPermissions()
}

function toggle(name, on) {
	selected.value = on ? [...selected.value, name] : selected.value.filter((item) => item !== name)
}

async function savePermissions() {
	savingPermissions.value = true
	try {
		const { data } = await api.patch(`/api/roles/${role.value.id}`, { capabilities: selected.value })
		remember(data.data)
		// If this is the person's own role, what they may do just changed.
		queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug], exact: true })
		toast(copy.permissionsSaved)
		backToPermissions()
	} catch (e) {
		if (!endsSession(e)) toast(errorMessage(e, copy.permissionsFailed), 'error')
	} finally {
		savingPermissions.value = false
	}
}

const router = useRouter()
const deleteOpen = ref(false)
const deleteError = ref('')
const deleting = ref(false)

function askDelete() {
	deleteError.value = ''
	deleteOpen.value = true
}

async function destroy() {
	const { id, label: deletedLabel } = role.value
	deleting.value = true
	deleteError.value = ''

	try {
		await api.delete(`/api/roles/${id}`)
	} catch (e) {
		deleting.value = false
		// 422 "held by 3 members…" — the server's sentence is the clearest one.
		if (!endsSession(e)) deleteError.value = errorMessage(e, copy.deleteFailed)
		return
	}

	deleting.value = false
	deleteOpen.value = false
	toast(fill(copy.deleted, { label: deletedLabel }))
	await router.replace(`/${workspace.slug}/settings/roles`)
	queryClient.removeQueries({ queryKey: ['workspace', workspace.slug, 'roles', String(id)] })
	queryClient.invalidateQueries({ queryKey: ['workspace', workspace.slug, 'roles'], exact: true })
}
</script>

<template>
	<div>
		<RouterLink
			:to="`/${workspace.slug}/settings/roles`"
			class="inline-flex min-h-10 items-center gap-1.5 text-[15px] font-semibold text-accent-text"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			{{ copy.back }}
		</RouterLink>

		<div v-if="isPending" class="mt-6 space-y-3">
			<div class="h-9 w-[240px] animate-pulse rounded-control bg-surface-subtle" />
			<div class="h-[280px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="panel mt-6 rounded-card bg-surface p-8">
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">
				{{ error?.response?.status === 404 ? copy.notFound : copy.errorTitle }}
			</h2>
			<button v-if="error?.response?.status !== 404" class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">
				{{ copy.retry }}
			</button>
		</div>

		<template v-else>
			<span class="mt-4 flex h-8 w-fit items-center rounded-chip px-3 text-[13px] font-extrabold" :class="[tone.bg, tone.fg]">{{ copy.overline }}</span>
			<h1 class="mt-3 text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-text max-md:text-[30px]">{{ role.label }}</h1>
			<p class="mt-2 text-secondary">{{ members }}</p>

			<p v-if="role.is_admin" class="mt-6 rounded-control bg-accent-soft px-4 py-3 text-[14px] text-accent-soft-text">
				{{ copy.adminNote }}
			</p>

			<form
				v-if="editable"
				class="panel mt-8 rounded-card bg-surface p-7 max-md:p-5"
				@submit.prevent="saveLabel"
			>
				<div class="flex max-w-[640px] items-end gap-3 @max-xl:flex-col @max-xl:items-stretch">
					<div class="flex-1">
						<TextField v-model="label" :label="copy.name" autocomplete="off" :error="labelError" />
					</div>
					<Button type="submit" variant="secondary" :loading="savingLabel" :inactive="label.trim() === role.label">
						{{ copy.save }}
					</Button>
				</div>
			</form>

			<section :class="editable ? 'mt-6' : 'mt-8'" class="panel rounded-card bg-surface p-7 max-md:p-5">
				<h2 ref="permissionsHeading" tabindex="-1" class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-muted">{{ copy.permissions }}</h2>

				<div v-if="modulesFailed" class="mt-4" role="alert">
					<p class="text-secondary">{{ copy.permissionsLoadFailed }}</p>
					<button type="button" class="min-h-10 text-[15px] font-semibold text-accent-text" @click="retryModules()">
						{{ copy.retry }}
					</button>
				</div>

				<div v-else-if="!modules" class="mt-6 h-[120px] animate-pulse rounded-control bg-surface-subtle" />

				<!-- The permission groups side by side when there is room. -->
				<div v-else class="grid grid-cols-1 gap-x-8 @4xl:grid-cols-3">
					<fieldset v-for="group in modules" :key="group.module" class="mt-6">
						<legend class="text-[13px] font-bold text-muted">
							{{ copy.modules[group.module] ?? group.module }}
						</legend>
						<label
							v-for="capability in group.capabilities"
							:key="capability.name"
							class="mt-3 flex items-start gap-3 text-[15px] text-text"
						>
							<input
								type="checkbox"
								:checked="has(capability.name)"
								:disabled="!capabilitiesEditable || !can(capability.name)"
								class="mt-0.5 size-5 accent-accent disabled:opacity-60"
								@change="toggle(capability.name, $event.target.checked)"
							/>
							<span>
								{{ capability.label }}
								<span v-if="capabilitiesEditable && !can(capability.name)" class="block text-[14px] text-muted">
									{{ copy.notYours }}
								</span>
							</span>
						</label>
					</fieldset>
				</div>

				<!-- The bar below appears behind every checkbox; this says that it did. Always
				     here, because a live region has to exist before its text changes. -->
				<p class="sr-only" role="status">{{ capabilitiesEditable && dirty ? copy.unsaved : '' }}</p>

				<div v-if="capabilitiesEditable && dirty" class="mt-7 flex justify-end gap-3 border-t border-divider pt-6">
					<Button variant="secondary" @click="discard">{{ copy.discard }}</Button>
					<Button :loading="savingPermissions" @click="savePermissions">{{ copy.savePermissions }}</Button>
				</div>
			</section>

			<div v-if="editable && !role.is_admin" class="mt-8">
				<Button variant="secondary" @click="askDelete">{{ copy.delete }}</Button>
			</div>

			<ConfirmDialog
				v-model:open="deleteOpen"
				:title="fill(copy.deleteTitle, { label: role.label })"
				:body="copy.deleteBody"
				:confirm-label="copy.deleteConfirm"
				:cancel-label="copy.cancel"
				:close-label="copy.close"
				:loading="deleting"
				:error="deleteError"
				@confirm="destroy"
			/>
		</template>
	</div>
</template>
