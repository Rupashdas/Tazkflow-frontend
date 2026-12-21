<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import TextField from '@/ui/TextField.vue'
import { api, endsSession, errorMessage, fieldErrors } from '@/lib/api'
import { fill } from '@/lib/fill'
import { toast } from '@/lib/toast'
import { useCan } from '@/features/workspaces/useCan'
import { useCurrentWorkspace } from '@/features/workspaces/queries'
import { slugChars, trimDashes } from '@/features/workspaces/slug'
import { generalCopy } from './copy'

const copy = generalCopy.screen
const { data: workspace, isPending, isError, refetch } = useCurrentWorkspace()
const queryClient = useQueryClient()
const { can } = useCan()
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
	const old = workspace.value.slug
	slug.value = trimDashes(slug.value)
	savingSlug.value = true
	slugError.value = ''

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
</script>

<template>
	<div class="max-w-[720px]">
		<p class="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">{{ copy.overline }}</p>
		<h1 class="mt-2.5 text-[28px] font-bold tracking-[-0.02em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<div v-if="isPending" class="mt-8 h-[220px] animate-pulse rounded-card bg-surface-subtle" />

		<div v-else-if="isError" class="mt-8 rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<template v-else>
			<section class="mt-8 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5">
				<h2 class="text-[20px] font-semibold text-text">{{ copy.detailsTitle }}</h2>
				<dl class="mt-5 grid grid-cols-[140px_1fr] gap-x-6 gap-y-4 text-[15px] max-md:grid-cols-1 max-md:gap-y-1">
					<dt class="text-muted">{{ copy.name }}</dt>
					<dd class="text-text max-md:mb-3">{{ workspace.name }}</dd>
					<dt class="text-muted">{{ copy.url }}</dt>
					<dd class="text-text max-md:mb-3">tazkflow.app/{{ workspace.slug }}</dd>
					<dt class="text-muted">{{ copy.owner }}</dt>
					<dd class="text-text max-md:mb-3">{{ workspace.owner.name }}</dd>
					<dt class="text-muted">{{ copy.yourRole }}</dt>
					<dd class="text-text">{{ workspace.me.is_owner ? copy.youOwn : workspace.me.role?.label }}</dd>
				</dl>
			</section>

			<form
				v-if="can('workspace.settings.manage')"
				class="mt-6 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5"
				@submit.prevent="saveName"
			>
				<div class="flex items-end gap-3 max-md:flex-col max-md:items-stretch">
					<div class="flex-1">
						<TextField v-model="name" :label="copy.name" autocomplete="organization" :error="nameError" />
					</div>
					<Button type="submit" variant="secondary" :loading="savingName" :disabled="name.trim() === workspace.name">
						{{ copy.save }}
					</Button>
				</div>
			</form>

			<form
				v-if="can('workspace.settings.manage')"
				class="mt-6 rounded-card border border-border bg-surface p-7 shadow-card max-md:p-5"
				@submit.prevent="saveSlug"
			>
				<label for="workspace-slug" class="mb-2 block text-[14px] font-semibold text-text">{{ copy.url }}</label>
				<div class="flex items-start gap-3 max-md:flex-col max-md:items-stretch">
					<div
						class="flex h-[50px] flex-1 items-center rounded-control border bg-surface"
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
					<Button type="submit" variant="secondary" :loading="savingSlug" :disabled="trimDashes(slug) === workspace.slug || slug === ''">
						{{ copy.save }}
					</Button>
				</div>
				<p id="workspace-slug-help" class="mt-2 text-[14px]" :class="slugError ? 'text-danger-text' : 'text-muted'">
					{{ slugError || copy.urlHint }}
				</p>
			</form>
		</template>
	</div>
</template>
