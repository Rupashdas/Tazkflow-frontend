<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Info } from 'lucide-vue-next'
import WizardLayout from '@/layouts/WizardLayout.vue'
import Button from '@/ui/Button.vue'
import TextField from '@/ui/TextField.vue'
import { api, ensureCsrfCookie, fieldErrors, errorMessage } from '@/lib/api'
import { queryClient } from '@/lib/queryClient'
import { useWorkspaces } from '@/features/workspaces/queries'
import { slugChars, slugify, trimDashes } from '@/features/workspaces/slug'
import { onboardingCopy } from './copy'

const copy = onboardingCopy.create
const router = useRouter()

// Someone who already has a workspace came here by choice and may change
// their mind. For a first workspace the wizard is the only way in, so no exit.
const { data: workspaces } = useWorkspaces()
const canCancel = computed(() => (workspaces.value?.length ?? 0) > 0)

const name = ref('')
const slug = ref('')
const slugTouched = ref(false)

// A name in another script ("আমার দল") leaves nothing a-z to build from here,
// but the API transliterates it ("amar-dl"). Say so instead of an empty field.
const slugFromServer = computed(() => !slugTouched.value && slug.value === '' && name.value.trim() !== '')
const errors = ref({})
const formError = ref('')
const submitting = ref(false)

// The URL follows the name until the person edits it themselves.
watch(name, (value) => {
	if (!slugTouched.value) slug.value = slugify(value)
})

function onSlugInput(input) {
	slugTouched.value = true
	slug.value = slugChars(input.value)
	// When the cleaned value equals the old one (a second dash typed after a
	// dash), Vue sees no change and would leave the raw text in the field.
	input.value = slug.value
}

// The ends are trimmed when the person leaves the field. An emptied URL goes
// back to following the name, so the person always sees the URL that will be used.
function onSlugBlur() {
	slug.value = trimDashes(slug.value)
	if (slug.value !== '') return
	slugTouched.value = false
	slug.value = slugify(name.value)
}

async function submit() {
	// Enter submits without leaving the field, so blur may not have run.
	slug.value = trimDashes(slug.value)
	submitting.value = true
	errors.value = {}
	formError.value = ''

	try {
		await ensureCsrfCookie()
		const { data } = await api.post('/api/workspaces', {
			name: name.value,
			// A URL that still follows the name is left to the API, which adds
			// "-2" when it is taken or reserved instead of rejecting it.
			slug: slugTouched.value ? slug.value : undefined,
		})

		// The switcher's list is now out of date.
		await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
		await router.replace(`/welcome/${data.data.slug}/invite`)
	} catch (error) {
		errors.value = fieldErrors(error)
		if (Object.keys(errors.value).length === 0) {
			formError.value = errorMessage(error, copy.failed)
		}
	} finally {
		submitting.value = false
	}
}
</script>

<template>
	<WizardLayout :step="1">
		<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<form class="mt-8 flex flex-col gap-[26px]" @submit.prevent="submit">
			<p v-if="formError" class="rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">
				{{ formError }}
			</p>

			<TextField v-model="name" :label="copy.name" :hint="copy.nameHint" :error="errors.name" autocomplete="organization" />

			<div>
				<label class="mb-2 block text-[14px] font-semibold text-text" for="workspace-slug">{{ copy.slug }}</label>
				<div
					class="flex h-11 overflow-hidden rounded-control border focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-accent"
					:class="errors.slug ? 'border-danger' : 'border-border-strong'"
				>
					<span class="flex items-center border-r border-border-strong bg-surface-subtle px-3.5 text-[15px] text-secondary">
						tazkflow.app/
					</span>
					<input
						id="workspace-slug"
						:value="slug"
						autocomplete="off"
						class="min-w-0 flex-1 bg-surface px-4 text-[16px] text-text outline-none!"
						:aria-invalid="errors.slug ? 'true' : undefined"
						@input="onSlugInput($event.target)"
						@blur="onSlugBlur"
					/>
				</div>
				<p v-if="errors.slug" class="mt-2 text-[14px] text-danger-text">{{ errors.slug }}</p>
				<p v-else-if="slugFromServer" class="mt-2 text-[14px] text-muted" role="status">{{ copy.slugAuto }}</p>
				<p v-else class="mt-2 text-[14px] text-muted">{{ copy.slugHint }}</p>
			</div>

			<div class="flex gap-3.5 rounded-card border border-accent-soft bg-accent-soft p-4.5">
				<Info class="size-5 shrink-0 text-accent-soft-text" aria-hidden="true" />
				<div class="text-[15px] text-text">
					<p>{{ copy.note }}</p>
					<ul class="my-2 list-disc pl-5">
						<li v-for="role in copy.roles" :key="role">{{ role }}</li>
					</ul>
					<p>{{ copy.noteAfter }}</p>
				</div>
			</div>

			<div class="flex items-center justify-end gap-3.5 border-t border-divider pt-6.5">
				<!-- "/" opens the workspace they used last. -->
				<Button v-if="canCancel" variant="ghost" class="mr-auto" @click="router.push('/')">{{ copy.cancel }}</Button>
				<Button type="submit" :loading="submitting">{{ copy.submit }}</Button>
			</div>
		</form>
	</WizardLayout>
</template>
