<script setup>
/** Where someone with no workspace lands: join one they were invited to, or make one. */
import { computed, onMounted } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { useRoute, useRouter } from 'vue-router'
import { Plus } from 'lucide-vue-next'
import AuthLayout from '@/layouts/AuthLayout.vue'
import Button from '@/ui/Button.vue'
import { useMyInvitations } from '@/features/invitations/queries'
import { workspaceCopy } from '@/features/workspaces/copy'
import { fetchWorkspaces } from '@/features/workspaces/queries'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { initials } from '@/lib/initials'
import { useAuthStore } from '@/stores/useAuthStore'
import { onboardingCopy } from './copy'

const copy = onboardingCopy.start
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const queryClient = useQueryClient()
const { data: invitations, isPending, isError, refetch } = useMyInvitations()

// Someone who already has a workspace (back button, typed address) belongs there.
// Checked once on arrival, so it does not compete with the redirect after joining.
onMounted(async () => {
	// Without an answer the page still works: joining and creating report their own errors.
	const list = await fetchWorkspaces().catch(() => [])
	if (list.length) router.replace('/')
})

// Signing out empties auth.user while this page is still on screen.
const email = computed(() => auth.user?.email ?? '')

// Why they were sent here, when access to a workspace just ended.
const issue = computed(() => workspaceCopy.issues[route.query.issue] ?? '')

const invitedBy = (invitation) =>
	fill(copy.invitedBy, { name: invitation.invited_by, role: invitation.role ?? copy.defaultRole })

const {
	mutate: join,
	isPending: joining,
	variables: joiningOne,
	error: joinError,
} = useMutation({
	mutationFn: async (invitation) => (await api.post(`/api/my-invitations/${invitation.id}/join`)).data.data,
	onSuccess: async (joined) => {
		await queryClient.invalidateQueries({ queryKey: ['workspaces'] })
		await router.replace(`/${joined.slug}`)
	},
	// Used or expired meanwhile: the fresh list no longer offers it.
	onError: () => queryClient.invalidateQueries({ queryKey: ['my-invitations'] }),
})

const joinProblem = computed(() =>
	joinError.value && !endsSession(joinError.value) ? errorMessage(joinError.value, copy.joinFailed) : '',
)

async function signOut() {
	await auth.logout()
	await router.replace('/login')
}
</script>

<template>
	<AuthLayout>
		<p v-if="issue" class="mb-6 rounded-control bg-warning-soft px-4 py-3 text-[14px] text-warning-text" role="status">
			{{ issue }}
		</p>

		<h1 class="text-[32px] leading-[1.1] font-extrabold tracking-[-0.03em] text-text">{{ copy.title }}</h1>
		<p class="mt-2 text-secondary">{{ copy.subtitle }}</p>

		<p v-if="joinProblem" class="mt-6 rounded-control bg-danger-soft px-4 py-3 text-[14px] text-danger-text" role="alert">
			{{ joinProblem }}
		</p>

		<div v-if="isPending" class="mt-6 h-[76px] animate-pulse rounded-card bg-surface-subtle" />

		<div v-else-if="isError" class="mt-6">
			<p class="text-[15px] text-text">{{ copy.errorTitle }}</p>
			<button class="mt-2 min-h-10 text-[15px] font-bold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<template v-else-if="invitations.length">
			<h2 class="mt-7 text-[15px] font-extrabold text-text">{{ copy.invitations }}</h2>
			<ul class="mt-3 flex flex-col gap-3">
				<li v-for="invitation in invitations" :key="invitation.id" class="flex flex-wrap items-center gap-3.5 rounded-card border border-border p-4">
					<span
						class="flex size-11 shrink-0 items-center justify-center rounded-control bg-accent-soft text-[15px] font-extrabold text-accent-soft-text"
						aria-hidden="true"
					>
						{{ initials(invitation.workspace.name) }}
					</span>
					<span class="min-w-0 flex-1">
						<span class="block text-[16px] font-extrabold break-words text-text">{{ invitation.workspace.name }}</span>
						<span class="block text-[14px] text-muted">{{ invitedBy(invitation) }}</span>
					</span>
					<!-- On a phone the button takes its own line, so the name is never cut off. -->
					<Button
						class="max-md:w-full"
						:aria-label="fill(copy.joinTo, { workspace: invitation.workspace.name })"
						:loading="joining && joiningOne?.id === invitation.id"
						:disabled="joining && joiningOne?.id !== invitation.id"
						@click="join(invitation)"
					>
						{{ copy.join }}
					</Button>
				</li>
			</ul>
		</template>

		<p v-else class="mt-6 rounded-card bg-surface-raised p-5 text-[15px] text-secondary">
			{{ fill(copy.none, { email }) }}
		</p>

		<div class="mt-7 border-t border-divider pt-6">
			<Button block :variant="invitations?.length === 0 ? 'primary' : 'secondary'" @click="router.push('/welcome')">
				<Plus class="size-4" aria-hidden="true" />
				{{ copy.create }}
			</Button>
		</div>

		<template #footer>
			<span class="break-all">{{ fill(copy.signedInAs, { email }) }}</span>
			<button class="ml-2 min-h-10 font-bold text-accent-text" @click="signOut">{{ copy.signOut }}</button>
		</template>
	</AuthLayout>
</template>
