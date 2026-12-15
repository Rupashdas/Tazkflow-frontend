<script setup>
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import Button from '@/ui/Button.vue'
import { api, endsSession, errorMessage } from '@/lib/api'
import { fill } from '@/lib/fill'
import { formatDate } from '@/lib/intl'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/useAuthStore'
import { useWorkspaceStore } from '@/stores/useWorkspaceStore'
import { useCan } from '@/features/workspaces/useCan'
import { useInvitations } from './queries'
import { membersCopy } from './copy'

const copy = membersCopy.invitations
const auth = useAuthStore()
const workspace = useWorkspaceStore()
const queryClient = useQueryClient()
const { can } = useCan()
const { data: invitations, isPending, isError, refetch } = useInvitations()

const invitationsKey = () => ['workspace', workspace.slug, 'invitations']

const {
	mutate: resend,
	isPending: resending,
	variables: resendingOne,
} = useMutation({
	mutationFn: (invitation) => api.post(`/api/invitations/${invitation.id}/resend`),
	onSuccess: (_, invitation) => toast(fill(copy.resent, { email: invitation.email })),
	onError: (error) => {
		if (!endsSession(error)) toast(errorMessage(error, copy.resendFailed), 'error')
	},
	// A resend gives an expired invitation a new expiry date.
	onSettled: () => queryClient.invalidateQueries({ queryKey: invitationsKey() }),
})

const when = (invitation) =>
	(invitation.status === 'expired' ? copy.expiredOn : copy.expires).replace(
		'{date}',
		formatDate(invitation.expires_at, auth.user.preferences),
	)
</script>

<template>
	<div>
		<div v-if="isPending" class="space-y-2">
			<div v-for="n in 2" :key="n" class="h-[72px] animate-pulse rounded-card bg-surface-subtle" />
		</div>

		<div v-else-if="isError" class="rounded-card border border-border bg-surface p-8 shadow-card">
			<h2 class="text-[20px] font-semibold text-text">{{ copy.errorTitle }}</h2>
			<button class="mt-4 text-[15px] font-semibold text-accent-text" @click="refetch()">{{ copy.retry }}</button>
		</div>

		<p
			v-else-if="invitations.length === 0"
			class="rounded-card border border-border bg-surface p-8 text-center text-secondary shadow-card"
		>
			{{ copy.empty }}
		</p>

		<ul v-else class="divide-y divide-divider rounded-card border border-border bg-surface shadow-card">
			<li v-for="invitation in invitations" :key="invitation.id" class="flex min-h-[72px] items-center gap-4 px-5 py-3">
				<div class="min-w-0 flex-1">
					<p class="truncate text-[15px] font-semibold text-text">{{ invitation.email }}</p>
					<p class="truncate text-[14px] text-muted">{{ copy.invitedBy.replace('{name}', invitation.invited_by.name) }}</p>
				</div>

				<span class="w-[180px] shrink-0 truncate text-[15px] text-secondary">{{ invitation.role?.label }}</span>

				<span class="w-[120px] shrink-0">
					<span
						class="rounded-chip px-2 py-1 text-[14px] font-medium"
						:class="invitation.status === 'expired' ? 'bg-warning-soft text-warning-text' : 'bg-accent-soft text-accent-soft-text'"
					>
						{{ invitation.status === 'expired' ? copy.expired : copy.pending }}
					</span>
				</span>

				<span class="w-[150px] shrink-0 text-[14px] text-muted">{{ when(invitation) }}</span>

				<div class="flex w-[120px] shrink-0 justify-end">
					<Button
						v-if="can('members.invite')"
						variant="ghost"
						:loading="resending && resendingOne?.id === invitation.id"
						@click="resend(invitation)"
					>
						{{ copy.resend }}
					</Button>
				</div>
			</li>
		</ul>
	</div>
</template>
