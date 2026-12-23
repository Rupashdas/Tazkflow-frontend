<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import ConfirmDialog from '@/ui/ConfirmDialog.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { forgetWorkspace } from '@/features/workspaces/forget'
import { useCan } from '@/features/workspaces/useCan'
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import { slugChars, trimDashes } from '@/features/workspaces/slug'
import DeleteWorkspaceDialog from './DeleteWorkspaceDialog.vue'
import TransferOwnershipDialog from './TransferOwnershipDialog.vue'
import { generalCopy } from './copy'

const copy = generalCopy.screen
const transferCopy = generalCopy.transfer
const removeCopy = generalCopy.remove
const { data: workspace, isPending, isError, refetch } = useCurrentWorkspace()
const queryClient = useQueryClient()
const { can, isOwner } = useCan()
const route = useRoute()
const router = useRouter()

const name = ref('')
const nameError = ref('')
const savingName = ref(false)

// Fill the field once the workspace arrives, and again if it changes elsewhere.
watch(
	() => workspace.value?.name,
	(value) => {
		if (value !== undefined) name.value = value
	},
	{ immediate: true },
)

/** PATCH /workspace answers with the whole workspace, "me" included. */
function remember(updated) {
	queryClient.setQueryData(['workspace', updated.slug], updated)
	// The switcher and the workspace list show the name too.
	queryClient.invalidateQueries({ queryKey: ['workspaces'] })
}

async function saveName() {
	// The button is dimmed then, but it stays in the tab order and Enter in the
	// field still submits, so the no-op is refused here rather than by disabling.
	if (name.value.trim() === workspace.name) return
	savingName.value = true
	nameError.value = ''
	try {
		const { data } = await api.patch('/api/workspace', { name: name.value.trim() })
		remember(data.data)
		toast(fill(copy.nameSaved, { name: data.data.name }))
	} catch (error) {
		if (endsSession(error)) return
		nameError.value = fieldErrors(error).name ?? errorMessage(error, copy.saveFailed)
	} finally {
		savingName.value = false
	}
}

const slug = ref('')
const slugError = ref('')
const savingSlug = ref(false)

watch(
	() => workspace.value?.slug,
	(value) => {
		if (value !== undefined) slug.value = value
	},
	{ immediate: true },
)

function onSlugInput(input) {
	slug.value = slugChars(input.value)
	// When the cleaned value equals the old one, Vue sees no change and would
	// leave the raw text in the field.
	input.value = slug.value
}

async function saveSlug() {
	slugError.value = ''
	slug.value = trimDashes(slug.value)
	// An address of nothing, or of dashes alone, is said on the field rather
	// than by dimming the button: a disabled button drops out of the tab order,
	// so someone on the keyboard cannot reach it to find out why it does nothing.
	if (slug.value === '') {
		slugError.value = copy.urlRequired
		return
	}
	// The button is dimmed then, but it stays in the tab order and Enter in the
	// field still submits, so the no-op is refused here rather than by disabling.
	if (slug.value === workspace.value.slug) return
	const old = workspace.value.slug
	savingSlug.value = true

	try {
		const { data } = await api.patch('/api/workspace', { slug: slug.value })
		remember(data.data)
		// Same page, new address. The guard sets and remembers the new slug,
		// so every request after this one carries it.
		await router.replace({ name: route.name, params: { ...route.params, workspace: data.data.slug } })
		// Nothing may keep answering to the old address.
		queryClient.removeQueries({ queryKey: ['workspace', old] })
		toast(fill(copy.urlSaved, { slug: data.data.slug }))
	} catch (error) {
		if (endsSession(error)) return
		slugError.value = fieldErrors(error).slug ?? errorMessage(error, copy.saveFailed)
	} finally {
		savingSlug.value = false
	}
}

const transferOpen = ref(false)
const deleteOpen = ref(false)

const leaveOpen = ref(false)
const leaveError = ref('')
const leaving = ref(false)

async function leave() {
	const { name, slug: old } = workspace.value
	leaving.value = true
	leaveError.value = ''

	try {
		await api.post('/api/workspace/leave')
	} catch (error) {
		leaving.value = false
		if (!endsSession(error)) leaveError.value = errorMessage(error, copy.leaveFailed)
		return
	}

	// Forget it everywhere before moving, so nothing asks for it again.
	forgetWorkspace(old)

	toast(fill(copy.left, { name }))
	// The landing page opens another workspace, or the join-or-create page when none is left.
	await router.replace('/')
}
</script>

<template>
	<div>
		<h1 class="text-[40px] leading-[1.05] font-extrabold tracking-[-0.035em] text-text max-md:text-[30px]">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<div v-if="isPending" class="mt-8 h-[220px] animate-pulse rounded-card bg-surface-subtle" />

		<div v-else-if="isError" class="panel mt-8 rounded-card bg-surface p-8">
			<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<template v-else>
			<!-- Two columns when there is room: what the workspace is on the left, what can be changed on the right. -->
			<div class="mt-8 grid grid-cols-1 items-start gap-6 @5xl:grid-cols-2">
				<section class="panel rounded-card bg-surface p-7 max-md:p-5">
					<h2 class="text-[12px] font-extrabold tracking-[0.1em] uppercase text-muted">{{ copy.detailsTitle }}</h2>
					<dl class="mt-5 grid grid-cols-[140px_1fr] gap-x-6 gap-y-4 text-[15px] @max-xl:grid-cols-1 @max-xl:gap-y-1">
						<dt class="text-muted">{{ copy.name }}</dt>
						<dd class="text-text @max-xl:mb-3">{{ workspace.name }}</dd>
						<dt class="text-muted">{{ copy.url }}</dt>
						<dd class="text-text @max-xl:mb-3">tazkflow.app/{{ workspace.slug }}</dd>
						<dt class="text-muted">{{ copy.owner }}</dt>
						<dd class="text-text @max-xl:mb-3">{{ workspace.owner.name }}</dd>
						<dt class="text-muted">{{ copy.yourRole }}</dt>
						<dd class="text-text">{{ workspace.me.is_owner ? copy.youOwn : workspace.me.role?.label }}</dd>
					</dl>
				</section>

				<div v-if="can('workspace.settings.manage')" class="flex flex-col gap-6">
					<form
						class="panel rounded-card bg-surface p-7 max-md:p-5"
						@submit.prevent="saveName"
					>
						<div class="flex items-end gap-3 @max-xl:flex-col @max-xl:items-stretch">
							<div class="flex-1">
								<TextField v-model="name" :label="copy.name" autocomplete="organization" :error="nameError" />
							</div>
							<Button type="submit" variant="secondary" :loading="savingName" :inactive="name.trim() === workspace.name">
								{{ copy.save }}
							</Button>
						</div>
					</form>

					<form
						class="panel rounded-card bg-surface p-7 max-md:p-5"
						@submit.prevent="saveSlug"
					>
						<label for="workspace-slug" class="mb-2 block text-[14px] font-semibold text-text">{{ copy.url }}</label>
						<div class="flex items-start gap-3 @max-xl:flex-col @max-xl:items-stretch">
							<div
								class="flex h-11 flex-1 items-center rounded-control border bg-surface"
								:class="slugError ? 'border-danger' : 'border-border-strong'"
							>
								<span class="pl-4 text-[16px] text-muted">tazkflow.app/</span>
								<input
									id="workspace-slug"
									:value="slug"
									autocomplete="off"
									spellcheck="false"
									:aria-invalid="slugError ? 'true' : undefined"
									aria-describedby="workspace-slug-help"
									class="h-full min-w-0 flex-1 bg-transparent pr-4 text-[16px] text-text outline-none"
									@input="onSlugInput($event.target)"
								/>
							</div>
							<Button type="submit" variant="secondary" :loading="savingSlug" :inactive="trimDashes(slug) === workspace.slug">
								{{ copy.save }}
							</Button>
						</div>
						<!-- Two elements, so the error arrives as a new alert rather than a hint that changed. -->
						<p v-if="slugError" id="workspace-slug-help" class="mt-2 text-[14px] text-danger-text" role="alert">{{ slugError }}</p>
						<p v-else id="workspace-slug-help" class="mt-2 text-[14px] text-muted">{{ copy.urlHint }}</p>
					</form>
				</div>
			</div>

			<section class="mt-10">
				<h2 class="text-[13px] font-bold text-danger-text">{{ copy.dangerTitle }}</h2>
				<div class="panel mt-3 divide-y divide-divider rounded-card bg-surface">
					<div v-if="isOwner" class="flex items-center justify-between gap-6 p-6 @max-xl:flex-col @max-xl:items-start">
						<div>
							<p class="text-[15px] font-semibold text-text">{{ transferCopy.rowTitle }}</p>
							<p class="mt-1 text-[14px] text-muted">{{ transferCopy.rowBody }}</p>
						</div>
						<Button variant="secondary" @click="transferOpen = true">{{ transferCopy.open }}</Button>
					</div>
					<div v-if="isOwner" class="flex items-center justify-between gap-6 p-6 @max-xl:flex-col @max-xl:items-start">
						<div>
							<p class="text-[15px] font-semibold text-text">{{ removeCopy.rowTitle }}</p>
							<p class="mt-1 text-[14px] text-muted">{{ removeCopy.rowBody }}</p>
						</div>
						<Button variant="danger" @click="deleteOpen = true">{{ removeCopy.open }}</Button>
					</div>
					<div v-if="!isOwner" class="flex items-center justify-between gap-6 p-6 @max-xl:flex-col @max-xl:items-start">
						<div>
							<p class="text-[15px] font-semibold text-text">{{ copy.leaveTitle }}</p>
							<p class="mt-1 text-[14px] text-muted">{{ copy.leaveBody }}</p>
						</div>
						<Button variant="secondary" @click="leaveError = ''; leaveOpen = true">{{ copy.leave }}</Button>
					</div>
				</div>
			</section>

			<ConfirmDialog
				v-model:open="leaveOpen"
				:title="fill(copy.leaveConfirmTitle, { name: workspace.name })"
				:body="fill(copy.leaveConfirmBody, { name: workspace.name })"
				:confirm-label="copy.leaveConfirm"
				:cancel-label="copy.cancel"
				:close-label="copy.close"
				:loading="leaving"
				:error="leaveError"
				@confirm="leave"
			/>

			<TransferOwnershipDialog v-model:open="transferOpen" :workspace="workspace" />
			<DeleteWorkspaceDialog v-model:open="deleteOpen" :workspace="workspace" />
		</template>
	</div>
</template>
