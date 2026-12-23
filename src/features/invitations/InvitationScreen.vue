<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AuthLayout from '@/layouts/AuthLayout.vue'
import Button from '@/ui/Button.vue'
import TextField from '@/ui/TextField.vue'
import { api, ensureCsrfCookie, fieldErrors, errorMessage } from '@/lib/api'
import { queryClient } from '@/lib/queryClient'
import { useAuthStore } from '@/stores/useAuthStore'
import { fill } from '@/lib/fill'
import { invitationCopy as copy } from './copy'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

// The router decodes params, so a token of "..%2Froles" arrives as "../roles"
// and would retarget the request to /api/roles. Encoding keeps it one segment.
const path = `/api/invitations/${encodeURIComponent(String(route.params.token ?? ''))}`
const invitation = ref(null)
const loading = ref(true)
/** The server's reason when the invitation is gone for good (404/410). */
const invalid = ref('')
/** No usable answer (offline, 429, 5xx): the invitation may be fine. */
const loadFailed = ref(false)
const name = ref('')
const password = ref('')
const passwordConfirmation = ref('')
const errors = ref({})
const formError = ref('')
const working = ref(false)

/** Which of the five situations this visitor is in. */
const mode = computed(() => {
	const data = invitation.value
	if (!data) return 'create'
	if (!auth.isLoggedIn) return data.account_exists ? 'signIn' : 'create'
	if (auth.user?.email.toLowerCase() !== data.email.toLowerCase()) return 'wrongAccount'
	// The API only lets a confirmed address join.
	return auth.user.email_verified ? 'join' : 'confirmFirst'
})

const title = computed(() => fill(copy.title, { workspace: invitation.value?.workspace.name }))
const invitedBy = computed(() =>
	fill(copy.invitedBy, {
		name: invitation.value?.invited_by,
		role: invitation.value?.role ?? copy.defaultRole,
	}),
)

async function load() {
	loading.value = true
	loadFailed.value = false

	try {
		const { data } = await api.get(path)
		invitation.value = data.data
		// Invited without a name: the API then holds the address, or in older
		// invitations the part before the @. Neither is what they are called.
		const { name: invited, email } = data.data
		const unnamed = invited.toLowerCase() === email.toLowerCase() || invited === email.split('@')[0]
		name.value = unnamed ? '' : invited
	} catch (error) {
		const status = error.response?.status

		// 404 not found, 410 used or expired: the server says which.
		if (status === 404 || status === 410) invalid.value = errorMessage(error, copy.invalidBody)
		else loadFailed.value = true
	} finally {
		loading.value = false
	}
}

onMounted(load)

async function enter(slug) {
	await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
	await router.replace(`/${slug}`)
}

async function accept() {
	working.value = true
	errors.value = {}
	formError.value = ''

	// The field can start empty, and the API's answer to that is not one to show.
	if (!name.value.trim()) {
		errors.value = { name: copy.nameRequired }
		working.value = false
		return
	}

	try {
		await ensureCsrfCookie()
		const { data } = await api.post(`${path}/accept`, {
			name: name.value,
			password: password.value,
			password_confirmation: passwordConfirmation.value,
		})

		// Accepting signs them in and confirms the address in one step.
		auth.setUser(data.data)
		await enter(invitation.value.workspace.slug)
	} catch (error) {
		// They registered somewhere else after this page loaded: show sign in instead.
		if (error.response?.status === 409) {
			invitation.value.account_exists = true
			return
		}

		errors.value = fieldErrors(error)
		if (Object.keys(errors.value).length === 0) {
			formError.value = errorMessage(error, copy.failed)
		}
	} finally {
		working.value = false
	}
}

async function join() {
	working.value = true
	formError.value = ''

	try {
		await ensureCsrfCookie()
		const { data } = await api.post(`${path}/join`)
		await enter(data.data.slug)
	} catch (error) {
		formError.value = errorMessage(error, copy.failed)
	} finally {
		working.value = false
	}
}

async function signOut() {
	await auth.logout()
	// Same page, now as a guest, so the invitation can be taken up properly.
	router.go(0)
}
</script>

<template>
	<AuthLayout>
		<p v-if="loading" class="text-muted">{{ copy.loading }}</p>

		<template v-else-if="invalid">
			<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.invalidTitle }}</h1>
			<p class="mt-2 text-secondary">{{ invalid }}</p>
		</template>

		<template v-else-if="loadFailed">
			<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ copy.loadFailedTitle }}</h1>
			<p class="mt-2 text-secondary">{{ copy.loadFailedBody }}</p>
			<div class="mt-8">
				<Button @click="load">{{ copy.retry }}</Button>
			</div>
		</template>

		<template v-else>
			<h1 class="text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] text-text">{{ title }}</h1>
			<p class="mt-2 text-secondary">{{ invitedBy }}</p>

			<p v-if="formError" class="mt-6 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">
				{{ formError }}
			</p>

			<!-- No account yet: make one and join in the same step. -->
			<form v-if="mode === 'create'" class="mt-8 flex flex-col gap-[22px]" @submit.prevent="accept">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.createTitle }}</h2>
				<TextField v-model="name" :label="copy.name" autocomplete="name" :error="errors.name" />
				<TextField
					v-model="password"
					:label="copy.password"
					type="password"
					autocomplete="new-password"
					:hint="copy.passwordHint"
					:error="errors.password"
				/>
				<TextField v-model="passwordConfirmation" :label="copy.confirm" type="password" autocomplete="new-password" />
				<Button type="submit" block :loading="working">{{ copy.accept }}</Button>
			</form>

			<!-- Signed in with the invited address: one button. -->
			<div v-else-if="mode === 'join'" class="mt-8">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.joinTitle }}</h2>
				<div class="mt-5">
					<Button :loading="working" @click="join">{{ copy.join }}</Button>
				</div>
			</div>

			<!-- Signed in with the invited address, not confirmed yet. ?next brings them back here. -->
			<div v-else-if="mode === 'confirmFirst'" class="mt-8">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.confirmFirstTitle }}</h2>
				<p class="mt-2 text-secondary">{{ fill(copy.confirmFirstBody, { email: auth.user.email }) }}</p>
				<div class="mt-5">
					<Button @click="router.push({ path: '/verify-email', query: { next: route.fullPath } })">
						{{ copy.confirmFirst }}
					</Button>
				</div>
			</div>

			<!-- Has an account but is not signed in. Login's ?next brings them back. -->
			<div v-else-if="mode === 'signIn'" class="mt-8">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.haveAccountTitle }}</h2>
				<p class="mt-2 text-secondary">{{ fill(copy.haveAccountBody, { email: invitation.email }) }}</p>
				<div class="mt-5">
					<Button @click="router.push({ path: '/login', query: { next: route.fullPath } })">{{ copy.signIn }}</Button>
				</div>
			</div>

			<!-- Signed in as someone else. The API refuses this, so we say why first. -->
			<div v-else class="mt-8">
				<h2 class="text-[20px] font-extrabold tracking-[-0.02em] text-text">{{ copy.wrongAccountTitle }}</h2>
				<p class="mt-2 text-secondary">
					{{ fill(copy.wrongAccountBody, { email: invitation.email, current: auth.user?.email }) }}
				</p>
				<div class="mt-5">
					<Button variant="secondary" @click="signOut">{{ copy.signOut }}</Button>
				</div>
			</div>
		</template>
	</AuthLayout>
</template>
