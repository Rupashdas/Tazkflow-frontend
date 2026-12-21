<script setup>
import { computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WizardLayout from '@/layouts/WizardLayout.vue'
import Button from '@/ui/Button.vue'
import { useRoles } from '@/features/roles/queries'
import { useInviteForm } from '@/features/members/useInviteForm'
import InviteRows from '@/features/members/InviteRows.vue'
import { membersCopy } from '@/features/members/copy'
import { fill } from '@/lib/fill'
import { onboardingCopy } from './copy'

const copy = onboardingCopy.invite
const rowsCopy = membersCopy.inviteRows
const route = useRoute()
const router = useRouter()
const { data: roles, error: rolesError } = useRoles()

// Without roles every row would send role_id 0, so Send waits for them.
const rolesReady = computed(() => (roles.value?.length ?? 0) > 0)

// A member who opens this URL directly has no roles.view and gets a 403.
const rolesProblem = computed(() => {
	if (!rolesError.value) return ''
	return rolesError.value.response?.status === 403 ? copy.noPermission : copy.rolesFailed
})

// The wizard runs right after creating the workspace, so its owner may hand out every role.
const form = reactive(useInviteForm(roles))

const roleOptions = computed(() =>
	(roles.value ?? []).map((role) => ({ value: String(role.id), label: role.label, hint: rowsCopy.roleHints[role.name] })),
)

const submitLabel = computed(() =>
	form.filled.length === 1 ? rowsCopy.submitOne : fill(rowsCopy.submit, { count: form.filled.length }),
)

function finish() {
	router.replace(`/${route.params.workspace}`)
}

async function send() {
	if (await form.send()) finish()
}
</script>

<template>
	<WizardLayout :step="2">
		<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<p
			v-if="rolesProblem || form.formError"
			class="mt-6 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text"
			role="alert"
		>
			{{ rolesProblem || form.formError }}
		</p>

		<!-- A form, so Enter in an address sends. novalidate: the rows show their own errors. -->
		<form novalidate @submit.prevent="send">
			<div class="mt-7">
				<InviteRows :form="form" :role-options="roleOptions" />
			</div>

			<div class="mt-8 flex items-center justify-between gap-3.5 border-t border-divider pt-6.5">
				<Button variant="ghost" @click="finish">{{ copy.later }}</Button>
				<Button type="submit" :loading="form.sending" :disabled="form.filled.length === 0 || !rolesReady">{{ submitLabel }}</Button>
			</div>
		</form>
	</WizardLayout>
</template>
